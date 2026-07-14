/**
 * Stage: Schema Mutation & Dynamic ID Resolution
 * Enforces schema versioning (schemaVersion: 1) and resolves category/wallet name strings to document IDs.
 */

/**
 * Resolves user-friendly wallet/category name strings to real Firestore document IDs.
 * Prevents the AI from guessing or fabricating IDs.
 * 
 * @param {Object} parsedTx - The raw parsed transaction from the AI agent
 * @param {Object} userContext - Current user workspace categories and wallets
 * @returns {Object} Adjusted transaction payload with correct ID fields
 */
export function resolveNamesToIds(parsedTx, userContext) {
  const result = { ...parsedTx };
  const categories = userContext?.categories || [];
  const wallets = userContext?.wallets || [];
  const defaultWalletId = userContext?.defaultWalletId || null;

  // 1. Resolve Category ID
  const rawCat = parsedTx.categoryId || parsedTx.categoryName || parsedTx.category;
  if (rawCat) {
    const matched = categories.find(c => 
      c.name.toLowerCase() === String(rawCat).toLowerCase() ||
      c.id.toLowerCase() === String(rawCat).toLowerCase()
    );
    result.categoryId = matched ? matched.id : 'uncategorized';
  } else {
    result.categoryId = 'uncategorized';
  }
  
  // Cleanup names
  delete result.categoryName;
  delete result.category;

  // 2. Resolve Wallet IDs based on Transaction Type
  if (result.type === 'expense') {
    const rawWallet = result.fromWalletId || result.walletId || result.fromWalletName || result.walletName || result.wallet || result.fromWallet;
    if (rawWallet) {
      const matched = wallets.find(w => 
        w.name.toLowerCase() === String(rawWallet).toLowerCase() ||
        w.id.toLowerCase() === String(rawWallet).toLowerCase()
      );
      result.fromWalletId = matched ? matched.id : defaultWalletId;
    } else {
      result.fromWalletId = defaultWalletId;
    }
    result.toWalletId = null;
  } 
  
  else if (result.type === 'income') {
    const rawWallet = result.toWalletId || result.walletId || result.toWalletName || result.walletName || result.wallet || result.toWallet;
    if (rawWallet) {
      const matched = wallets.find(w => 
        w.name.toLowerCase() === String(rawWallet).toLowerCase() ||
        w.id.toLowerCase() === String(rawWallet).toLowerCase()
      );
      result.toWalletId = matched ? matched.id : defaultWalletId;
    } else {
      result.toWalletId = defaultWalletId;
    }
    result.fromWalletId = null;
  } 
  
  else if (result.type === 'transfer') {
    const rawFrom = result.fromWalletId || result.fromWalletName || result.fromWallet;
    const rawTo = result.toWalletId || result.toWalletName || result.toWallet;

    if (rawFrom) {
      const matched = wallets.find(w => 
        w.name.toLowerCase() === String(rawFrom).toLowerCase() ||
        w.id.toLowerCase() === String(rawFrom).toLowerCase()
      );
      result.fromWalletId = matched ? matched.id : defaultWalletId;
    } else {
      result.fromWalletId = defaultWalletId;
    }

    if (rawTo) {
      const matched = wallets.find(w => 
        w.name.toLowerCase() === String(rawTo).toLowerCase() ||
        w.id.toLowerCase() === String(rawTo).toLowerCase()
      );
      result.toWalletId = matched ? matched.id : defaultWalletId;
    } else {
      result.toWalletId = defaultWalletId;
    }
  }

  // Cleanup helper attributes
  delete result.walletId;
  delete result.walletName;
  delete result.fromWalletName;
  delete result.toWalletName;
  delete result.wallet;
  delete result.fromWallet;
  delete result.toWallet;

  return result;
}

/**
 * Sanitizes and formats the transaction payload.
 */
export function validateAndSanitizeTransaction(transaction, defaultWalletId) {
  if (!transaction) {
    throw new Error("Transaction payload is missing.");
  }

  const t = { ...transaction };

  if (!t.type || !['income', 'expense', 'transfer'].includes(t.type)) {
    t.type = 'expense';
  }

  let amt = parseFloat(t.amount);
  if (isNaN(amt) || amt < 0) {
    amt = 0;
  }
  t.amount = Number(amt.toFixed(2));

  // Enforce correct fields
  if (t.type === 'expense') {
    t.fromWalletId = t.fromWalletId || defaultWalletId;
    t.toWalletId = null;
  } else if (t.type === 'income') {
    t.toWalletId = t.toWalletId || defaultWalletId;
    t.fromWalletId = null;
  } else if (t.type === 'transfer') {
    t.fromWalletId = t.fromWalletId || defaultWalletId;
    t.toWalletId = t.toWalletId || defaultWalletId;
  }

  if (t.note) {
    t.note = String(t.note).replace(/<[^>]*>/g, '').trim();
  } else {
    t.note = '';
  }

  if (!t.date || isNaN(Date.parse(t.date))) {
    const today = new Date();
    t.date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  } else {
    const d = new Date(t.date);
    t.date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  t.categoryId = t.categoryId ? String(t.categoryId).trim() : 'uncategorized';

  return t;
}

/**
 * Enforces strict enterprise schema mutation v1 response wrappers.
 * 
 * @param {string} action - Intent action: 'CREATE', 'UPDATE', 'DELETE'
 * @param {Object} payload - Sanitized payload data
 * @returns {Object} Strict versioned schema mapping
 */
export function enforceStrictSchema(action, payload) {
  let mappedAction = 'CREATE_TRANSACTION';
  if (action === 'UPDATE') mappedAction = 'UPDATE_TRANSACTION';
  if (action === 'DELETE') mappedAction = 'DELETE_TRANSACTION';

  return {
    schemaVersion: 1,
    action: mappedAction,
    payload
  };
}
