import admin from "firebase-admin";
import crypto from "crypto";
import { callModel } from "../config/fallbackMatrix.js";
import { runSupervisor } from "./supervisor.js";
import { runTransactionAgent } from "./transactionAgent.js";
import { runQueryAgent } from "./queryAgent.js";
import { compressTransactions } from "../utilities/tokenCompressor.js";
import {
  resolveNamesToIds,
  validateAndSanitizeTransaction,
  enforceStrictSchema,
} from "../utilities/dataValidator.js";
import {
  checkPromptSafety,
  validateConfidence,
} from "../utilities/promptSanitizer.js";
import { logAuditEvent } from "../utilities/auditLogger.js";
import { toolRegistry } from "./toolRegistry.js";

let firestoreDb = null;

/**
 * Initializes firebase-admin.
 */
export function initFirebaseAdmin() {
  if (firestoreDb) return firestoreDb;

  const useEmulator = process.env.VITE_USE_FIREBASE_EMULATOR === "true";
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID || "budgeity";

  if (useEmulator) {
    process.env.FIRESTORE_EMULATOR_HOST = "localhost:8085";
    process.env.FIREBASE_AUTH_EMULATOR_HOST = "localhost:9099";
    console.log("[FirebaseAdmin] Emulator host enabled for controller.");
  }

  if (admin.apps.length > 0) {
    firestoreDb = admin.firestore();
    return firestoreDb;
  }

  try {
    const envRaw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (envRaw) {
      const sa = JSON.parse(envRaw);
      admin.initializeApp({
        credential: admin.credential.cert(sa),
        projectId: sa.project_id || projectId,
      });
    } else if (useEmulator) {
      admin.initializeApp({ projectId });
    } else {
      console.error(
        "[FirebaseAdmin] Missing FIREBASE_SERVICE_ACCOUNT environment variable. Firestore writes will fail.",
      );
      admin.initializeApp({ projectId });
    }
  } catch (err) {
    console.error("[FirebaseAdmin] Controller init error:", err.message);
  }

  firestoreDb = admin.firestore();
  return firestoreDb;
}

/**
 * The Hardened Master API Execution Loop.
 *
 * @param {string} prompt - User chat input prompt
 * @param {Object} userContext - Current user state containing wallets, categories, budgets, goals, transactions
 * @param {Object} options - Custom execution options
 * @returns {Promise<Object>} Execution output contract payload
 */
export async function executeChatWorkflow(prompt, userContext, options = {}) {
  const startTime = Date.now();
  const requestId = options.requestId || crypto.randomUUID();
  const modelsCalled = [];
  let intents = [];
  let success = false;

  // 1. Stage 0 Safety Guard
  const safetyCheck = checkPromptSafety(prompt);
  if (!safetyCheck.safe) {
    const errorResponse = {
      status: "SAFETY_VIOLATION",
      tldr: "Your message contains **blocked content** and has been rejected for safety reasons.",
      payload: {
        reason: safetyCheck.reason,
      },
    };

    // Log failed audit event
    await logAuditEvent({
      requestId,
      prompt,
      intents: ["SAFETY_BLOCKED"],
      modelsCalled,
      latencyMs: Date.now() - startTime,
      success: false,
      tokenCounts: { input: 0, output: 0 },
      costEst: 0,
    });

    return errorResponse;
  }

  const chatHistory = options.history || [];
  let formattedHistory = "";
  if (chatHistory.length > 0) {
    // Only send last 8 messages to prevent context bloat and token exhaustions
    const recentHistory = chatHistory.slice(-8);
    formattedHistory =
      "=== Conversation History ===\n" +
      recentHistory
        .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
        .join("\n") +
      "\n============================\n\n";
  }

  try {
    // 2. Call Simplified Supervisor
    modelsCalled.push("SUPERVISOR");
    const supervisorResult = await runSupervisor(
      formattedHistory + prompt,
      requestId,
    );
    intents = supervisorResult.intents || ["CHAT"];
    const confidence = supervisorResult.confidence || 1.0;

    // 3. Stage 0 Confidence Guard
    const confidenceCheck = validateConfidence(confidence);
    if (confidenceCheck) {
      // Log audit
      await logAuditEvent({
        requestId,
        prompt,
        intents,
        modelsCalled,
        latencyMs: Date.now() - startTime,
        success: true,
        tokenCounts: { input: 100, output: 20 },
        costEst: 0,
      });
      return confidenceCheck;
    }

    let toolLogs = [];
    let queryFacts = null;
    let docsContext = null;
    let writeRequired = false;

    let updatedState = {
      wallets: [...(userContext.wallets || [])],
      goals: [...(userContext.goals || [])],
      transactions: [...(userContext.transactions || [])],
    };

    const compressed = compressTransactions(userContext.transactions || []);
    const defaultWalletId = userContext.defaultWalletId || null;

    // 4. Sequential Intent Processing Loop
    for (const intent of intents) {
      if (intent === "TRANSACTION") {
        const containsDestructive =
          /\b(delete|remove|erase|clear|wipe)\b/i.test(prompt);

        if (containsDestructive) {
          // Destructive intent: Query Parser first to identify target transaction
          modelsCalled.push("TRANSACTION");
          const parsedTx = await runTransactionAgent(
            prompt,
            {
              categories: userContext.categories,
              wallets: userContext.wallets,
              recentTransactions: compressed.recentTransactions,
            },
            requestId,
          );

          if (
            parsedTx.action === "DELETE" ||
            (parsedTx.transaction && parsedTx.transaction.id)
          ) {
            const targetId = parsedTx.transaction.id;
            const actualTx = (userContext.transactions || []).find(
              (tx) => tx.id === targetId,
            );

            if (actualTx) {
              // Halt pipeline and return explicit confirmation contract payload
              modelsCalled.push("RESPONSE_GENERATOR");
              const confirmationPrompt = `Create a delete confirmation statement for a transaction of amount $${actualTx.amount.toFixed(2)} with note "${actualTx.note || ""}" on date ${actualTx.date}. Warn that user confirmation is required.`;
              const confirmationTldr = await callModel(
                "RESPONSE_GENERATOR",
                `You are the Budgeity Response assistant. Create a brief delete confirmation warning.
Prompt: ${confirmationPrompt}
Rule: Return a crisp, brief, non-technical TL;DR summary using bold text anchors for actions and cash metrics. No conversational fluff.`,
                { requestId },
              );

              // Log audit event before return
              await logAuditEvent({
                requestId,
                prompt,
                intents,
                modelsCalled,
                latencyMs: Date.now() - startTime,
                success: true,
                tokenCounts: { input: 500, output: 120 },
                costEst: 0,
              });

              return {
                status: "AWAITING_CONFIRMATION",
                actionRequired: "DELETE",
                tldr: confirmationTldr.trim(),
                payload: {
                  transactionId: targetId,
                  transaction: actualTx,
                },
              };
            }
          }
        }

        // Standard transaction parsing (CREATE or UPDATE)
        modelsCalled.push("TRANSACTION");
        const parsedTx = await runTransactionAgent(
          prompt,
          {
            categories: userContext.categories,
            wallets: userContext.wallets,
            recentTransactions: compressed.recentTransactions,
          },
          requestId,
        );

        // Backend String-to-ID Resolution
        const resolvedTx = resolveNamesToIds(parsedTx.transaction, userContext);

        // Sanitization & wallet injection
        const sanitizedTx = validateAndSanitizeTransaction(
          resolvedTx,
          defaultWalletId,
        );

        // Enforce mutation schema versioning v1
        const schemaEnvelope = enforceStrictSchema(
          parsedTx.action,
          sanitizedTx,
        );

        if (schemaEnvelope.action === "CREATE_TRANSACTION") {
          const runResult = toolRegistry.createTransaction(
            schemaEnvelope.payload,
            updatedState,
            requestId,
          );
          updatedState = runResult.updatedState;
          toolLogs.push(runResult.log);
          writeRequired = true;
        } else if (schemaEnvelope.action === "UPDATE_TRANSACTION") {
          const runResult = toolRegistry.updateTransaction(
            schemaEnvelope.payload,
            updatedState,
            requestId,
          );
          updatedState = runResult.updatedState;
          toolLogs.push(runResult.log);
          writeRequired = true;
        }
      } else if (intent === "QUERY") {
        // Run Fetch Ledger Stats tool
        const statsResult = toolRegistry.fetchLedgerStats(
          updatedState,
          requestId,
        );
        toolLogs.push(statsResult.log);

        // Fetch structured facts from query agent
        modelsCalled.push("QUERY");
        queryFacts = await runQueryAgent(
          formattedHistory + prompt,
          userContext,
          compressed,
          requestId,
        );
        toolLogs.push(
          `[${requestId}] Query Fact Agent extracted structured numbers/computations.`,
        );
      } else if (intent === "CALCULATION") {
        const statsResult = toolRegistry.fetchLedgerStats(
          updatedState,
          requestId,
        );
        toolLogs.push(statsResult.log);

        // Treat calculations as structured fact querying
        modelsCalled.push("QUERY");
        queryFacts = await runQueryAgent(
          prompt,
          userContext,
          compressed,
          requestId,
        );
        toolLogs.push(`[${requestId}] Calculation facts parsed and analyzed.`);
      } else if (intent === "CHAT") {
        // Retrieve Product Guide documentation
        const guideDocs = toolRegistry.searchGuideDocs(requestId);
        docsContext = guideDocs.content;
        toolLogs.push(guideDocs.log);
      }
    }

    // 5. Firestore Write syncing if enabled and write was performed
    if (writeRequired && (options.writeToFirestore || options.authorizeWrite)) {
      try {
        const db = initFirebaseAdmin();
        const uid = userContext.uid;
        const wsId = userContext.activeWorkspaceId || uid;
        const wsType = userContext.activeWorkspaceType || "personal";

        const docRef =
          wsType === "personal"
            ? db.collection("users").doc(uid)
            : db
                .collection("households")
                .doc(wsId)
                .collection("data")
                .doc("finance");

        await docRef.set(
          {
            transactions: updatedState.transactions,
            wallets: updatedState.wallets,
            goals: updatedState.goals,
            _meta: {
              lastUpdated: new Date().toISOString(),
              lastUpdatedBy: uid,
              hardenedAgentUpdate: true,
            },
          },
          { merge: true },
        );

        toolLogs.push(
          `[${requestId}] Synced ledger updates to Firestore database.`,
        );
      } catch (dbErr) {
        console.error("[Controller] Firestore write error:", dbErr.message);
        toolLogs.push(
          `[${requestId}] Failed to sync changes to database: ${dbErr.message}`,
        );
      }
    }

    // 6. Stage 3: Unified Response Generator
    modelsCalled.push("RESPONSE_GENERATOR");

    const categoryNames = {};
    (userContext?.categories || []).forEach((c) => {
      categoryNames[c.id] = c.name;
    });
    const shoppingListFriendly = (userContext.shoppingList || []).map(
      (item) => ({
        id: item.id,
        name: item.name,
        estimatedAmount: item.estimatedAmount,
        quantity: item.quantity,
        categoryName:
          categoryNames[item.categoryId] || item.categoryId || "uncategorized",
        status: item.status,
        priority: item.priority,
      }),
    );

    const generatorPrompt = `You are the Budgeity Response Assistant.
Based on the execution tool logs, raw factual calculations, and guide context, compile the final answer to the user.

${formattedHistory ? `=== Previous Conversation ===\n${formattedHistory}\n` : ""}
User Question: "${prompt}"
Tool Registry Logs: ${JSON.stringify(toolLogs)}
Query Facts: ${JSON.stringify(queryFacts || {})}
Active Shopping List: ${JSON.stringify(shoppingListFriendly)}
Guide Context Reference: ${docsContext ? "Available" : "Unavailable"}
${docsContext ? `=== Guide Context ===\n${docsContext}\n=====================` : ""}

Presentation Rule:
Return a crisp, brief, non-technical TL;DR summary using bold text anchors for actions and cash metrics. No conversational fluff or introductory text. Always format amounts with currency symbols (e.g., $100.00).
CRITICAL: Never hallucinate, invent, or make up placeholder/fake data. If a specific data collection (such as the shopping list, wallets, transactions, budgets, or goals) is empty, not provided, or does not exist in the context, explicitly state that you don't have access. Do not assume or generate fake values (like "shopping item for $0.00").

Example output format:
Created **$15.00** expense under **Food**. Your total spending is updated to **$450.00**.`;

    const finalResponse = await callModel(
      "RESPONSE_GENERATOR",
      generatorPrompt,
      { requestId },
    );

    success = true;

    // Log Audit Event
    await logAuditEvent({
      requestId,
      prompt,
      intents,
      modelsCalled,
      latencyMs: Date.now() - startTime,
      success,
      tokenCounts: { input: 1200, output: 250 },
      costEst: 0,
    });

    return {
      status: "SUCCESS",
      intents,
      tldr: finalResponse.trim(),
      updatedState: writeRequired ? updatedState : null,
      responseData: {
        requestId,
        toolLogs,
        queryFacts,
      },
    };
  } catch (error) {
    console.error("[Controller] Execution loop crash error:", error.message);

    // Log crash audit event
    await logAuditEvent({
      requestId,
      prompt,
      intents,
      modelsCalled,
      latencyMs: Date.now() - startTime,
      success: false,
      tokenCounts: { input: 0, output: 0 },
      costEst: 0,
    });

    return {
      status: "ERROR",
      tldr: "An **internal error** prevented me from processing your request. Please try again.",
      payload: {
        requestId,
        error: error.message,
      },
    };
  }
}

/**
 * Enforces confirmed transaction deletes.
 */
export async function executeConfirmedDelete(
  transactionId,
  userContext,
  options = {},
) {
  const startTime = Date.now();
  const requestId = options.requestId || crypto.randomUUID();

  // Call delete registry tool
  const runResult = toolRegistry.deleteTransaction(
    transactionId,
    userContext,
    requestId,
  );
  if (!runResult.success) {
    throw new Error(runResult.log);
  }

  const updatedState = runResult.updatedState;

  if (options.writeToFirestore || options.authorizeWrite) {
    const db = initFirebaseAdmin();
    const uid = userContext.uid;
    const wsId = userContext.activeWorkspaceId || uid;
    const wsType = userContext.activeWorkspaceType || "personal";

    const docRef =
      wsType === "personal"
        ? db.collection("users").doc(uid)
        : db
            .collection("households")
            .doc(wsId)
            .collection("data")
            .doc("finance");

    await docRef.set(
      {
        transactions: updatedState.transactions,
        wallets: updatedState.wallets,
        goals: updatedState.goals,
        _meta: {
          lastUpdated: new Date().toISOString(),
          lastUpdatedBy: uid,
          hardenedAgentDelete: true,
        },
      },
      { merge: true },
    );
  }

  // Recalculate metrics for response generator
  const compressed = compressTransactions(updatedState.transactions);

  const generatorPrompt = `You are the Budgeity Response Assistant.
Based on the execution details, compile the final answer to the user.

Execution Details:
Successfully deleted transaction ID ${transactionId} with registered tool registry.
Updated Metrics:
- Total Income: $${compressed.metrics.totalIncome}
- Total Spending: $${compressed.metrics.totalSpending}
- Net Cash Flow: $${compressed.metrics.netCashFlow}

Presentation Rule:
Return a crisp, brief, non-technical TL;DR summary using bold text anchors for actions and cash metrics. No conversational fluff or introductory text. Always format amounts with currency symbols.`;

  const finalResponse = await callModel("RESPONSE_GENERATOR", generatorPrompt, {
    requestId,
  });

  // Log Audit Event
  await logAuditEvent({
    requestId,
    prompt: `CONFIRMED_DELETE_${transactionId}`,
    intents: ["TRANSACTION"],
    modelsCalled: ["RESPONSE_GENERATOR"],
    latencyMs: Date.now() - startTime,
    success: true,
    tokenCounts: { input: 300, output: 80 },
    costEst: 0,
  });

  return {
    status: "SUCCESS",
    tldr: finalResponse.trim(),
    updatedState,
  };
}
