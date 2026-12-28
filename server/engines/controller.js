import admin from "firebase-admin";
import crypto from "crypto";
import { callModel, getLiveAiConfig } from "../config/fallbackMatrix.js";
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
import {
  formatMoney,
  getLanguageName,
  getUserLocalDate,
} from "../utilities/formatters.js";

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

function extractSettings(userContext = {}) {
  const s = userContext.settings || {};
  return {
    currency: s.currency || userContext.currency || "INR",
    numberSystem: s.numberSystem || userContext.numberSystem || "AUTO",
    language: s.language || userContext.language || "en",
    hideAmounts: Boolean(s.hideAmounts ?? userContext.hideAmounts ?? false),
    localDate: s.localDate || userContext.localDate || null,
    timezone: s.timezone || userContext.timezone || null,
  };
}

function friendlyErrorMessage(err) {
  const msg = String(err?.message || "");
  if (/\((429)\)/.test(msg) || /rate[- ]limit/i.test(msg)) {
    return "The AI is hitting a brief rate limit right now. Please try again in a few seconds — your message wasn't lost.";
  }
  if (/\((503|502|504)\)/.test(msg) || /high demand|unavailable/i.test(msg)) {
    return "The AI provider is temporarily busy right now. Please retry in a moment — your message wasn't lost.";
  }
  return "Something went wrong while processing that request. Please try again.";
}

function walletNameForId(id, wallets = [], goals = []) {
  const match = [...wallets, ...goals].find((w) => w.id === id);
  return match?.name || "Unknown wallet";
}

function categoryNameForId(id, categories = []) {
  const match = categories.find((c) => c.id === id);
  return match?.name || (id && id !== "uncategorized" ? id : "Uncategorized");
}

/**
 * The Hardened Master API Execution Loop.
 */
export async function executeChatWorkflow(prompt, userContext, options = {}) {
  const startTime = Date.now();
  const requestId = options.requestId || crypto.randomUUID();
  const requestedMode =
    options.mode === "deep" || options.mode === "fast" ? options.mode : "auto";
  let effectiveMode = requestedMode === "deep" ? "deep" : "fast";
  const settings = extractSettings(userContext);
  const modelsCalled = [];
  const modelsUsed = [];
  const modelTrace = [];
  const executionSteps = [];
  const assumptions = [];
  const receipts = [];
  let intents = [];
  let success = false;

  const onModelUsed = (m) => {
    if (m && !modelsUsed.includes(m)) modelsUsed.push(m);
  };
  const onModelTrace = (entry) => {
    if (entry) modelTrace.push(entry);
  };

  // Real-time step tracking + SSE emitter
  const reportStep = (id, label, status = "done") => {
    const idx = executionSteps.findIndex((s) => s.id === id);
    const entry = { id, label, status };
    if (idx !== -1) {
      executionSteps[idx] = entry;
    } else {
      executionSteps.push(entry);
    }
    try {
      options.onStep?.({ step: entry, steps: [...executionSteps] });
    } catch {
      // ignore stream listener errors
    }
  };

  // 1. Stage 0 Safety Guard
  const safetyCheck = checkPromptSafety(prompt);
  if (!safetyCheck.safe) {
    await logAuditEvent({
      requestId,
      prompt,
      intents: ["SAFETY_BLOCKED"],
      modelsCalled,
      latencyMs: Date.now() - startTime,
      success: false,
    });

    return {
      status: "SAFETY_VIOLATION",
      tldr: "I can't help with that request because it looks like it's trying to override my instructions or access internal keys.",
      payload: { reason: safetyCheck.reason },
      executionSteps: [{ label: "Safety check blocked request", status: "done" }],
    };
  }

  const chatHistory = options.history || [];
  const liveAiCfg = await getLiveAiConfig(null);
  const HISTORY_LIMIT = liveAiCfg.historyLimit || 24;
  let formattedHistory = "";
  if (chatHistory.length > 0) {
    const recentHistory = chatHistory.slice(-HISTORY_LIMIT);
    formattedHistory =
      "=== Conversation History ===\n" +
      recentHistory
        .map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`)
        .join("\n") +
      "\n============================\n\n";
  }

  try {
    // 2. Supervisor Intent Routing
    reportStep("supervisor", "Understanding your request", "running");
    modelsCalled.push("SUPERVISOR");
    const supervisorResult = await runSupervisor(
      formattedHistory + prompt,
      requestId,
      { mode: "fast", onModelUsed, onModelTrace },
    );
    intents = supervisorResult.intents || ["CHAT"];
    const confidence = supervisorResult.confidence ?? 0.95;

    // Auto mode: route complex queries/calculations/multi-item prompts to Deep (Flash)
    if (requestedMode === "auto") {
      const looksComplex =
        intents.includes("QUERY") ||
        intents.includes("CALCULATION") ||
        intents.length > 1 ||
        prompt.length > 120 ||
        /\b(and|also|all|every|compare|forecast|budget|month|year)\b/i.test(prompt);
      effectiveMode = looksComplex ? "deep" : "fast";
    }

    reportStep("supervisor", `Understood intent: ${intents.join(", ")}`, "done");

    // 3. Stage 0 Confidence Guard
    const confidenceCheck = validateConfidence(confidence);
    if (confidenceCheck) {
      await logAuditEvent({
        requestId,
        prompt,
        intents,
        modelsCalled,
        latencyMs: Date.now() - startTime,
        success: true,
      });
      return {
        ...confidenceCheck,
        executionSteps,
        modelsUsed,
        latencyMs: Date.now() - startTime,
      };
    }

    const toolLogs = [];
    let queryFacts = null;
    let docsContext = null;
    let writeRequired = false;
    const validationErrors = [];

    const wallets = userContext.wallets || [];
    const goals = userContext.goals || [];
    const categories = userContext.categories || [];
    const defaultWalletId = userContext.defaultWalletId || wallets[0]?.id || null;
    const defaultWallet = wallets.find((w) => w.id === defaultWalletId) || wallets[0] || null;

    const buildDebugTrace = (extra = {}) => ({
      requestId,
      modeRequested: requestedMode,
      modeEffective: effectiveMode,
      intents,
      historySentCount: Math.min(chatHistory.length, HISTORY_LIMIT),
      currency: settings.currency,
      defaultWallet: defaultWallet
        ? { id: defaultWallet.id, name: defaultWallet.name }
        : null,
      walletOrder: wallets.map((w, i) => ({
        index: i,
        id: w.id,
        name: w.name,
        balance: w.balance,
      })),
      modelTrace,
      ...extra,
    });

    let updatedState = {
      wallets: [...wallets],
      goals: [...goals],
      transactions: [...(userContext.transactions || [])],
    };

    let compressed = compressTransactions(
      userContext.transactions || [],
      categories,
      prompt,
      wallets,
    );

    const containsDestructive = /\b(delete|remove|erase|clear|wipe)\b/i.test(prompt);

    // 4. Intent Execution Loop
    for (const intent of intents) {
      if (intent === "TRANSACTION") {
        reportStep("tx", "Parsing transaction details", "running");
        modelsCalled.push("TRANSACTION");
        const txContextWithWallets = compressed.recentTransactions.map((t) => ({
          ...t,
          walletName:
            t.type === "income"
              ? walletNameForId(t.toWalletId, wallets, goals)
              : t.type === "transfer"
                ? `${walletNameForId(t.fromWalletId, wallets, goals)} → ${walletNameForId(t.toWalletId, wallets, goals)}`
                : walletNameForId(t.fromWalletId, wallets, goals),
        }));

        const parsedResult = await runTransactionAgent(
          prompt,
          {
            categories,
            wallets,
            defaultWalletId,
            settings,
            formattedHistory,
            recentTransactions: txContextWithWallets,
          },
          requestId,
          { mode: effectiveMode, onModelUsed, onModelTrace },
        );

        const actions = parsedResult.actions || [];
        const deleteTargets = [];
        const missingDeleteNotes = [];

        for (const item of actions) {
          const action = String(item.action || "").toUpperCase();
          const rawTx = item.transaction || {};

          if (action === "DELETE" || (containsDestructive && !action)) {
            const targetId = rawTx.id;
            const actualTx = targetId
              ? updatedState.transactions.find((tx) => tx.id === targetId)
              : null;

            if (actualTx) {
              if (!deleteTargets.some((t) => t.id === actualTx.id)) {
                deleteTargets.push({
                  ...actualTx,
                  categoryName: categoryNameForId(actualTx.categoryId, categories),
                  walletName:
                    actualTx.type === "income"
                      ? walletNameForId(actualTx.toWalletId, wallets, goals)
                      : actualTx.type === "transfer"
                        ? `${walletNameForId(actualTx.fromWalletId, wallets, goals)} → ${walletNameForId(actualTx.toWalletId, wallets, goals)}`
                        : walletNameForId(actualTx.fromWalletId, wallets, goals),
                });
              }
            } else {
              missingDeleteNotes.push(rawTx.note || "that transaction");
            }
            continue;
          }

          // Guard: NEVER fall through to CREATE if the user asked to delete/remove
          if (containsDestructive && action === "CREATE") {
            missingDeleteNotes.push(rawTx.note || "that transaction");
            continue;
          }

          // Resolve names -> IDs + capture assumptions & validation issues
          const resolved = resolveNamesToIds(rawTx, {
            categories,
            wallets,
            goals,
            defaultWalletId,
          });

          if (resolved.validationError) {
            validationErrors.push(resolved.validationError);
            continue;
          }

          assumptions.push(...resolved.assumptions);

          const sanitizedTx = validateAndSanitizeTransaction(
            resolved.transaction,
            defaultWalletId,
            settings,
            assumptions,
          );

          // Guarantee CREATE never reuses an ID from the LLM or an existing transaction
          if (action === "CREATE") {
            sanitizedTx.id = crypto.randomUUID();
          }

          const schemaEnvelope = enforceStrictSchema(action, sanitizedTx);

          if (schemaEnvelope.action === "CREATE_TRANSACTION") {
            const runResult = toolRegistry.createTransaction(
              schemaEnvelope.payload,
              updatedState,
              requestId,
              settings,
            );
            updatedState = runResult.updatedState;
            toolLogs.push(runResult.log);
            writeRequired = true;

            const createdTx = updatedState.transactions[0];
            receipts.push({
              action: "CREATE",
              id: createdTx?.id,
              type: sanitizedTx.type,
              amount: sanitizedTx.amount,
              note: sanitizedTx.note,
              date: sanitizedTx.date,
              walletName: resolved.walletDisplayName,
              categoryName: categoryNameForId(sanitizedTx.categoryId, categories),
            });
          } else if (schemaEnvelope.action === "UPDATE_TRANSACTION") {
            if (!sanitizedTx.id) {
              validationErrors.push(
                `I couldn't find **${sanitizedTx.note || "that transaction"}** in your recent entries to update.`,
              );
              continue;
            }
            const runResult = toolRegistry.updateTransaction(
              schemaEnvelope.payload,
              updatedState,
              requestId,
              settings,
            );
            if (runResult.success) {
              updatedState = runResult.updatedState;
              toolLogs.push(runResult.log);
              writeRequired = true;
              receipts.push({
                action: "UPDATE",
                id: sanitizedTx.id,
                type: sanitizedTx.type,
                amount: sanitizedTx.amount,
                note: sanitizedTx.note,
                date: sanitizedTx.date,
                walletName: resolved.walletDisplayName,
                categoryName: categoryNameForId(sanitizedTx.categoryId, categories),
              });
            } else {
              validationErrors.push(
                `I couldn't find transaction **${sanitizedTx.note || sanitizedTx.id}** to update.`,
              );
            }
          }
        }

        // If any DELETE targets were matched, halt & return batch confirmation contract
        if (deleteTargets.length > 0) {
          reportStep(
            "tx",
            `Found ${deleteTargets.length} transaction${deleteTargets.length === 1 ? "" : "s"} to confirm`,
            "done",
          );

          const totalAmt = deleteTargets.reduce(
            (sum, t) => sum + (parseFloat(t.amount) || 0),
            0,
          );
          const listText = deleteTargets
            .map(
              (t) =>
                `**${t.note || "Untitled"}** (${formatMoney(t.amount, settings)} · ${t.walletName})`,
            )
            .join(", ");

          const missingNote =
            missingDeleteNotes.length > 0
              ? `\n\nI couldn't find: ${missingDeleteNotes.map((n) => `**${n}**`).join(", ")}.`
              : "";

          const confirmationTldr =
            deleteTargets.length === 1
              ? `Ready to delete ${listText} on **${deleteTargets[0].date}**. Please confirm below — this will adjust your wallet balance.${missingNote}`
              : `Found **${deleteTargets.length} transactions** totaling **${formatMoney(totalAmt, settings)}**. Review the checklist below and confirm which ones to delete.${missingNote}`;

          await logAuditEvent({
            requestId,
            prompt,
            intents,
            modelsCalled,
            latencyMs: Date.now() - startTime,
            success: true,
          });

          return {
            status: "AWAITING_CONFIRMATION",
            actionRequired: "DELETE",
            intents,
            tldr: confirmationTldr,
            payload: {
              transactionId: deleteTargets[0].id,
              transaction: deleteTargets[0],
              transactionIds: deleteTargets.map((t) => t.id),
              transactions: deleteTargets,
            },
            executionSteps,
            modelsUsed,
            latencyMs: Date.now() - startTime,
            debugTrace: buildDebugTrace({ toolLogs, missingDeleteNotes }),
          };
        }

        if (missingDeleteNotes.length > 0 && receipts.length === 0) {
          validationErrors.push(
            `I couldn't find ${missingDeleteNotes.map((n) => `**${n}**`).join(", ")} in your transactions. Double-check the name or amount and I'll remove it for you.`,
          );
        }

        if (receipts.length > 0) {
          reportStep(
            "tx",
            `Applied ${receipts.length} ledger change${receipts.length === 1 ? "" : "s"}`,
            "done",
          );
        } else {
          reportStep("tx", "Checked transaction details", "done");
        }
      } else if (intent === "QUERY" || intent === "CALCULATION") {
        // Recompute aggregates if a TRANSACTION ran earlier in this same turn (prevents stale totals!)
        if (writeRequired) {
          compressed = compressTransactions(
            updatedState.transactions,
            categories,
            prompt,
            updatedState.wallets,
          );
        }

        reportStep(
          "query",
          intent === "QUERY"
            ? "Aggregating ledger & monthly totals"
            : "Running calculation analysis",
          "running",
        );

        modelsCalled.push("QUERY");
        queryFacts = await runQueryAgent(
          formattedHistory + prompt,
          { ...userContext, wallets: updatedState.wallets, goals: updatedState.goals, settings },
          compressed,
          requestId,
          { mode: effectiveMode, onModelUsed, onModelTrace },
        );
        reportStep(
          "query",
          intent === "QUERY"
            ? "Analyzed ledger & monthly totals"
            : "Completed calculation analysis",
          "done",
        );
        toolLogs.push(
          `[${requestId}] Extracted structured facts for ${intent.toLowerCase()}.`,
        );
      } else if (intent === "CHAT") {
        const guideDocs = toolRegistry.searchGuideDocs(requestId);
        docsContext = guideDocs.content;
        toolLogs.push(guideDocs.log);
        reportStep("docs", "Checked Budgeity feature guide", "done");
      }
    }

    // Short-circuit cleanly if only validation errors occurred (e.g. self-transfer or missing delete match)
    if (validationErrors.length > 0 && receipts.length === 0 && !queryFacts && !docsContext) {
      await logAuditEvent({
        requestId,
        prompt,
        intents,
        modelsCalled,
        latencyMs: Date.now() - startTime,
        success: true,
      });

      return {
        status: "CLARIFICATION_REQUIRED",
        intents,
        tldr: validationErrors.join("\n\n"),
        executionSteps,
        modelsUsed,
        assumptions: [...new Set(assumptions)],
        latencyMs: Date.now() - startTime,
        debugTrace: buildDebugTrace({ toolLogs, validationErrors }),
      };
    }

    // 5. Persist Firestore writes if needed
    if (writeRequired && (options.writeToFirestore || options.authorizeWrite)) {
      reportStep("db", "Saving changes to Firestore", "running");
      try {
        const db = initFirebaseAdmin();
        const uid = options.verifiedUid || userContext.uid;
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

        reportStep("db", "Saved changes to Firestore", "done");
        toolLogs.push(`[${requestId}] Synced ledger updates to Firestore database.`);
      } catch (dbErr) {
        console.error("[Controller] Firestore write error:", dbErr.message);
        reportStep("db", "Firestore sync failed", "error");
        toolLogs.push(
          `[${requestId}] Failed to sync changes to database: ${dbErr.message}`,
        );
      }
    }

    // 6. Deduplicated assumptions
    const uniqueAssumptions = [...new Set(assumptions)];

    // 7. Response Generator (warm, natural, settings-aware!)
    reportStep("reply", "Crafting your reply", "running");
    modelsCalled.push("RESPONSE_GENERATOR");

    const shoppingListFriendly = (userContext.shoppingList || []).map((item) => ({
      name: item.name,
      estimatedAmount: item.estimatedAmount,
      quantity: item.quantity,
      categoryName: categoryNameForId(item.categoryId, categories),
      status: item.status,
      priority: item.priority,
    }));

    const languageName = getLanguageName(settings.language);
    const localDate = getUserLocalDate(settings);
    const sampleMoney = formatMoney(100, settings);

    const numberedWalletsForPrompt = updatedState.wallets
      .map((w, i) => `${i + 1}. "${w.name}"${w.id === defaultWallet?.id ? " [DEFAULT]" : ""}`)
      .join(", ");

    const generatorPrompt = `You are Budgeity Co-Pilot — a warm, smart, genuinely helpful personal finance assistant. Always spell the app name accurately as "Budgeity".

USER SETTINGS (ALWAYS RESPECT THESE):
- Currency: ${settings.currency} (example format: ${sampleMoney}) — NEVER use "$" unless the currency is USD.
- Number system: ${settings.numberSystem}
- Language: Respond in ${languageName}.
- Default wallet: ${defaultWallet ? defaultWallet.name : "None"}
- Canonical wallet order (1-based): ${numberedWalletsForPrompt || "None"}
- Local date: ${localDate}

${formattedHistory ? `=== Previous Conversation ===\n${formattedHistory}\n` : ""}
User Message: "${prompt}"
Actions Completed (Receipts — SOURCE OF TRUTH): ${JSON.stringify(receipts)}
Assumptions Made: ${JSON.stringify(uniqueAssumptions)}
Validation Notes: ${JSON.stringify(validationErrors)}
Query Facts: ${JSON.stringify(queryFacts || {})}
Pre-Computed Wallet & Category Totals (SOURCE OF TRUTH): ${JSON.stringify(compressed.walletBreakdown || {})}
Active Shopping List: ${JSON.stringify(shoppingListFriendly)}
Tool Logs: ${JSON.stringify(toolLogs)}
${docsContext ? `=== Budgeity Feature Guide ===\n${docsContext}\n==============================` : ""}

CRITICAL GROUND-TRUTH & ACCURACY RULES:
- For EVERY completed action, copy the exact "walletName", "categoryName", "amount", "note", and "date" directly from "Actions Completed (Receipts)". NEVER guess a wallet name from the user's words like "second wallet" or from earlier chat turns — ALWAYS trust the receipt's exact "walletName"!
- When reporting spending totals or breakdowns, ALWAYS trust "Pre-Computed Wallet & Category Totals" and "Query Facts" verbatim.
- NEVER emit stray emojis or variation selectors inside words (like "Budge").

TONE & MARKDOWN STRUCTURE RULES:
1. Be warm, natural, clear, and helpful — like a sharp friend who is great with money (never cold or robotic).
2. Always format every monetary amount in **${settings.currency}** (e.g. ${sampleMoney}).
3. **Quick action confirmations** (added/updated transactions): Write 1–2 natural sentences confirming what was saved (exact amount, note, walletName from receipt, categoryName from receipt, date). Do NOT add extra headings or tables — the UI already renders clickable receipt cards below. If any assumptions were made (e.g. default wallet used), briefly mention them clearly so the user stays in control.
4. **Multi-step answers, tips, plans, or feature guides:** Use clean Markdown hierarchy:
   - Short section headings (\`### Heading\`) only when there are 2+ distinct parts.
   - **Numbered lists** (\`1. **Title**\\n   Short helpful sentence.\`) for steps, recommendations, or ordered items — our UI renders these as clean numbered step badges.
   - Bullet lists only for brief unordered facts.
   - Markdown tables only for side-by-side comparisons (e.g., 3+ wallets or monthly breakdowns).
5. **Accuracy:** Never invent or guess numbers, wallets, categories, or shopping items not present in the context. If data is missing or empty, say so plainly and suggest what the user can do next.
6. End with a helpful 1-line follow-up offer only when it adds real value (e.g., *"Want me to set a budget for Food?"*) — skip filler on simple confirmations.`;

    const rawFinalResponse = await callModel(
      "RESPONSE_GENERATOR",
      generatorPrompt,
      { requestId, mode: effectiveMode, onModelUsed, onModelTrace },
    );
    // Strip stray invisible zero-width chars / broken variation selectors sometimes emitted by LLMs
    const finalResponse = rawFinalResponse
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/Budge\uFE0F/g, "Budgeity");

    reportStep("reply", "Crafted reply", "done");

    success = true;
    const latencyMs = Date.now() - startTime;

    await logAuditEvent({
      requestId,
      prompt,
      intents,
      modelsCalled,
      latencyMs,
      success,
    });

    return {
      status: "SUCCESS",
      intents,
      tldr: finalResponse.trim(),
      updatedState: writeRequired ? updatedState : null,
      receipts: receipts.length > 0 ? receipts : undefined,
      assumptions: uniqueAssumptions.length > 0 ? uniqueAssumptions : undefined,
      executionSteps,
      modelsUsed,
      latencyMs,
      debugTrace: buildDebugTrace({ toolLogs }),
      responseData: {
        requestId,
        toolLogs,
        queryFacts,
      },
    };
  } catch (error) {
    console.error("[Controller] Execution loop crash error:", error.message);

    await logAuditEvent({
      requestId,
      prompt,
      intents,
      modelsCalled,
      latencyMs: Date.now() - startTime,
      success: false,
    });

    return {
      status: "ERROR",
      intents,
      tldr: friendlyErrorMessage(error),
      executionSteps,
      modelsUsed,
      latencyMs: Date.now() - startTime,
      debugTrace: {
        requestId,
        modeRequested: requestedMode,
        modeEffective: effectiveMode,
        intents,
        historySentCount: Math.min(chatHistory.length, HISTORY_LIMIT),
        modelTrace,
        error: error.message,
      },
      payload: {
        requestId,
        error: error.message,
      },
    };
  }
}

/**
 * Enforces confirmed single OR batch transaction deletes.
 */
export async function executeConfirmedDelete(
  transactionIdOrIds,
  userContext,
  options = {},
) {
  const startTime = Date.now();
  const requestId = options.requestId || crypto.randomUUID();
  const settings = extractSettings(userContext);
  const ids = Array.isArray(transactionIdOrIds)
    ? transactionIdOrIds.filter(Boolean)
    : transactionIdOrIds
      ? [transactionIdOrIds]
      : [];

  if (ids.length === 0) {
    throw new Error("No transaction IDs provided to delete.");
  }

  const runResult = toolRegistry.deleteTransactions(
    ids,
    userContext,
    requestId,
    settings,
  );
  if (!runResult.success) {
    throw new Error(runResult.log);
  }

  const updatedState = runResult.updatedState;

  if (options.writeToFirestore || options.authorizeWrite) {
    const db = initFirebaseAdmin();
    const uid = options.verifiedUid || userContext.uid;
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

  const deletedCount = runResult.deletedCount;
  const totalDeleted = runResult.deletedTransactions.reduce(
    (sum, t) => sum + (parseFloat(t.amount) || 0),
    0,
  );
  const tldr =
    deletedCount === 1
      ? `Done! Deleted **${runResult.deletedTransactions[0]?.note || "transaction"}** (**${formatMoney(totalDeleted, settings)}**) and restored your wallet balance.`
      : `Done! Deleted **${deletedCount} transactions** totaling **${formatMoney(totalDeleted, settings)}** and updated your wallet balances.`;

  const latencyMs = Date.now() - startTime;

  await logAuditEvent({
    requestId,
    prompt: `CONFIRMED_DELETE_${ids.join(",")}`,
    intents: ["TRANSACTION"],
    modelsCalled: [],
    latencyMs,
    success: true,
  });

  return {
    status: "SUCCESS",
    tldr,
    updatedState,
    executionSteps: [
      { label: `Deleted ${deletedCount} transaction${deletedCount === 1 ? "" : "s"}`, status: "done" },
      { label: "Updated wallet balances & saved to Firestore", status: "done" },
    ],
    latencyMs,
    debugTrace: {
      requestId,
      intents: ["TRANSACTION"],
      deletedIds: ids,
      deletedCount,
      modelTrace: [],
      toolLogs: [runResult.log],
    },
  };
}
