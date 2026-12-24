import { getUserLocalDate } from "./formatters.js";

/**
 * Matches a raw wallet string against the user's wallets/goals using:
 * exact ID, exact name, case-insensitive substring, and ordinals ("first wallet", "second wallet").
 */
function findWalletByName(raw, wallets = [], goals = []) {
  if (!raw) return null;
  const query = String(raw).trim().toLowerCase();
  if (!query) return null;

  const all = [...wallets, ...goals];

  // 1. Exact ID or name
  let matched = all.find(
    (w) =>
      String(w.id || "").toLowerCase() === query ||
      String(w.name || "").toLowerCase() === query,
  );
  if (matched) return matched;

  // 2. Ordinal references ("first wallet", "second wallet", "1st", "2nd")
  const ordinalMap = {
    first: 0,
    "1st": 0,
    second: 1,
    "2nd": 1,
    third: 2,
    "3rd": 2,
    fourth: 3,
    "4th": 3,
  };
  for (const [word, idx] of Object.entries(ordinalMap)) {
    if (query.includes(word) && wallets[idx]) {
      return wallets[idx];
    }
  }

  // 3. Partial / substring match on name
  matched = all.find((w) => {
    const name = String(w.name || "").toLowerCase();
    return name && (name.includes(query) || query.includes(name));
  });

  return matched || null;
}

/**
 * Resolves user-friendly wallet/category name strings to real Firestore document IDs
 * and records every assumption made so the AI can transparently disclose it.
 */
export function resolveNamesToIds(parsedTx, userContext) {
  const result = { ...parsedTx };
  const categories = userContext?.categories || [];
  const wallets = userContext?.wallets || [];
  const goals = userContext?.goals || [];
  const defaultWalletId = userContext?.defaultWalletId || wallets[0]?.id || null;
  const defaultWallet = wallets.find((w) => w.id === defaultWalletId) || wallets[0] || null;
  const assumptions = [];
  let validationError = null;

  const walletNameFor = (id) => {
    const found = [...wallets, ...goals].find((w) => w.id === id);
    return found?.name || id || "Unknown wallet";
  };

  // 1. Resolve Category ID
  const rawCat = parsedTx.categoryId || parsedTx.categoryName || parsedTx.category;
  if (rawCat) {
    const q = String(rawCat).trim().toLowerCase();
    const matched =
      categories.find(
        (c) =>
          String(c.name || "").toLowerCase() === q ||
          String(c.id || "").toLowerCase() === q,
      ) ||
      categories.find((c) => {
        const name = String(c.name || "").toLowerCase();
        return name && (name.includes(q) || q.includes(name));
      });

    if (matched) {
      result.categoryId = matched.id;
    } else {
      result.categoryId = "uncategorized";
      assumptions.push(`Category "${rawCat}" wasn't found, so I used **Uncategorized**.`);
    }
  } else {
    result.categoryId = "uncategorized";
    if (result.type !== "transfer") {
      assumptions.push("No category was specified, so I used **Uncategorized**.");
    }
  }

  delete result.categoryName;
  delete result.category;

  // 2. Resolve Wallet IDs based on Transaction Type
  if (result.type === "expense") {
    const rawWallet =
      result.fromWalletId ||
      result.walletId ||
      result.fromWalletName ||
      result.walletName ||
      result.wallet ||
      result.fromWallet;

    if (rawWallet) {
      const matched = findWalletByName(rawWallet, wallets, goals);
      if (matched) {
        result.fromWalletId = matched.id;
      } else if (defaultWallet) {
        result.fromWalletId = defaultWallet.id;
        assumptions.push(
          `Couldn't match wallet "${rawWallet}", so I used your default wallet **${defaultWallet.name}**.`,
        );
      } else {
        result.fromWalletId = defaultWalletId;
      }
    } else {
      result.fromWalletId = defaultWalletId;
      if (defaultWallet) {
        assumptions.push(
          `No wallet specified — used your default wallet **${defaultWallet.name}**.`,
        );
      }
    }
    result.toWalletId = null;
  } else if (result.type === "income") {
    const rawWallet =
      result.toWalletId ||
      result.walletId ||
      result.toWalletName ||
      result.walletName ||
      result.wallet ||
      result.toWallet;

    if (rawWallet) {
      const matched = findWalletByName(rawWallet, wallets, goals);
      if (matched) {
        result.toWalletId = matched.id;
      } else if (defaultWallet) {
        result.toWalletId = defaultWallet.id;
        assumptions.push(
          `Couldn't match wallet "${rawWallet}", so I used your default wallet **${defaultWallet.name}**.`,
        );
      } else {
        result.toWalletId = defaultWalletId;
      }
    } else {
      result.toWalletId = defaultWalletId;
      if (defaultWallet) {
        assumptions.push(
          `No wallet specified — used your default wallet **${defaultWallet.name}**.`,
        );
      }
    }
    result.fromWalletId = null;
  } else if (result.type === "transfer") {
    const rawFrom = result.fromWalletId || result.fromWalletName || result.fromWallet;
    const rawTo = result.toWalletId || result.toWalletName || result.toWallet;

    const matchedFrom = rawFrom ? findWalletByName(rawFrom, wallets, goals) : defaultWallet;
    const matchedTo = rawTo ? findWalletByName(rawTo, wallets, goals) : null;

    if (wallets.length < 2 && goals.length === 0) {
      validationError = `You only have one wallet (**${defaultWallet?.name || "unnamed"}**). Create a second wallet or goal before making a transfer.`;
    } else if (!matchedFrom) {
      validationError = `I couldn't find the source wallet "${rawFrom}". Available wallets: ${wallets.map((w) => `**${w.name}**`).join(", ")}.`;
    } else if (!matchedTo) {
      validationError = rawTo
        ? `I couldn't find the destination wallet "${rawTo}". Available wallets: ${[...wallets, ...goals].map((w) => `**${w.name}**`).join(", ")}.`
        : `Please specify which wallet or goal to transfer to. Available: ${[...wallets, ...goals].map((w) => `**${w.name}**`).join(", ")}.`;
    } else if (matchedFrom.id === matchedTo.id) {
      validationError = `Source and destination are both **${matchedFrom.name}**. Please pick two different wallets for a transfer.`;
    } else {
      result.fromWalletId = matchedFrom.id;
      result.toWalletId = matchedTo.id;
      if (!rawFrom && defaultWallet) {
        assumptions.push(
          `No source wallet specified — used your default wallet **${defaultWallet.name}**.`,
        );
      }
    }
  }

  delete result.walletId;
  delete result.walletName;
  delete result.fromWalletName;
  delete result.toWalletName;
  delete result.wallet;
  delete result.fromWallet;
  delete result.toWallet;

  return {
    transaction: result,
    assumptions,
    validationError,
    walletDisplayName:
      result.type === "income"
        ? walletNameFor(result.toWalletId)
        : result.type === "transfer"
          ? `${walletNameFor(result.fromWalletId)} → ${walletNameFor(result.toWalletId)}`
          : walletNameFor(result.fromWalletId),
  };
}

/**
 * Sanitizes and formats the transaction payload using the user's local timezone.
 */
export function validateAndSanitizeTransaction(transaction, defaultWalletId, settings = {}, assumptions = []) {
  if (!transaction) {
    throw new Error("Transaction payload is missing.");
  }

  const t = { ...transaction };

  if (!t.type || !["income", "expense", "transfer"].includes(t.type)) {
    t.type = "expense";
  }

  let amt = parseFloat(t.amount);
  if (isNaN(amt) || amt < 0) {
    amt = 0;
  }
  t.amount = Number(amt.toFixed(2));

  if (t.type === "expense") {
    t.fromWalletId = t.fromWalletId || defaultWalletId;
    t.toWalletId = null;
  } else if (t.type === "income") {
    t.toWalletId = t.toWalletId || defaultWalletId;
    t.fromWalletId = null;
  } else if (t.type === "transfer") {
    t.fromWalletId = t.fromWalletId || defaultWalletId;
    t.toWalletId = t.toWalletId || defaultWalletId;
  }

  t.note = t.note ? String(t.note).replace(/<[^>]*>/g, "").trim() : "";

  const localToday = getUserLocalDate(settings);
  if (!t.date || !/^\d{4}-\d{2}-\d{2}$/.test(String(t.date).trim())) {
    if (t.date && !isNaN(Date.parse(t.date))) {
      const d = new Date(t.date);
      t.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else {
      t.date = localToday;
      assumptions.push(`No date specified — used today (**${localToday}**).`);
    }
  } else {
    t.date = String(t.date).trim();
  }

  t.categoryId = t.categoryId ? String(t.categoryId).trim() : "uncategorized";

  return t;
}

export function enforceStrictSchema(action, payload) {
  let mappedAction = "CREATE_TRANSACTION";
  if (action === "UPDATE") mappedAction = "UPDATE_TRANSACTION";
  if (action === "DELETE") mappedAction = "DELETE_TRANSACTION";

  return {
    schemaVersion: 1,
    action: mappedAction,
    payload,
  };
}
