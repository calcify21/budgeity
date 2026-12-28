import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { formatMoney } from '../utilities/formatters.js';

/**
 * Tool Registry Engine for Budgeity.
 * Registers deterministic functions for execution hooks to enforce separation of concerns.
 */

/**
 * Local helper to adjust wallet or goal balances.
 */
function adjustEntityBalance(wallets, goals, targetId, amount) {
  if (!targetId) return { wallets, goals };
  const nextWallets = [...wallets];
  const nextGoals = [...goals];

  const goalIndex = nextGoals.findIndex(g => g.id === targetId);
  if (goalIndex !== -1) {
    nextGoals[goalIndex] = {
      ...nextGoals[goalIndex],
      currentBalance: (nextGoals[goalIndex].currentBalance || 0) + amount
    };
  } else {
    const walletIndex = nextWallets.findIndex(w => w.id === targetId);
    if (walletIndex !== -1) {
      nextWallets[walletIndex] = {
        ...nextWallets[walletIndex],
        balance: nextWallets[walletIndex].balance + amount
      };
    }
  }
  return { wallets: nextWallets, goals: nextGoals };
}

export const toolRegistry = {
  createTransaction: (payload, userContext, requestId = 'N/A', settings = {}) => {
    const updatedState = {
      wallets: [...(userContext.wallets || [])],
      goals: [...(userContext.goals || [])],
      transactions: [...(userContext.transactions || [])]
    };

    const tx = { ...payload };
    // Guarantee globally unique IDs even when multiple transactions are created in the same millisecond
    if (!tx.id || updatedState.transactions.some((existing) => existing.id === tx.id)) {
      tx.id = crypto.randomUUID();
    }
    tx.createdBy = userContext.email || "AI Agent";
    tx.lastModifiedBy = userContext.email || "AI Agent";

    // Apply ledger adjustments
    if (tx.type === 'income') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.toWalletId, tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (tx.type === 'expense') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.fromWalletId, -tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (tx.type === 'transfer') {
      let adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.fromWalletId, -tx.amount);
      adj = adjustEntityBalance(adj.wallets, adj.goals, tx.toWalletId, tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    }

    updatedState.transactions.unshift(tx);

    return {
      success: true,
      updatedState,
      log: `[${requestId}] Created ${tx.type} transaction (${tx.note || 'no note'}) of ${formatMoney(tx.amount, settings)} on ${tx.date}`
    };
  },

  updateTransaction: (payload, userContext, requestId = 'N/A', settings = {}) => {
    const updatedState = {
      wallets: [...(userContext.wallets || [])],
      goals: [...(userContext.goals || [])],
      transactions: [...(userContext.transactions || [])]
    };

    const targetId = payload.id;
    const oldTxIndex = updatedState.transactions.findIndex(tx => tx.id === targetId);
    if (oldTxIndex === -1) {
      return {
        success: false,
        updatedState,
        log: `[${requestId}] Transaction ID ${targetId} not found to update`
      };
    }

    const oldTx = updatedState.transactions[oldTxIndex];
    const newTx = { ...oldTx, ...payload };
    newTx.lastModifiedBy = userContext.email || "AI Agent";

    // 1. Revert Old Transaction balance impact
    if (oldTx.type === 'income') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, oldTx.toWalletId, -oldTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (oldTx.type === 'expense') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, oldTx.fromWalletId, oldTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (oldTx.type === 'transfer') {
      let adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, oldTx.fromWalletId, oldTx.amount);
      adj = adjustEntityBalance(adj.wallets, adj.goals, oldTx.toWalletId, -oldTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    }

    // 2. Apply New Transaction balance impact
    if (newTx.type === 'income') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, newTx.toWalletId, newTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (newTx.type === 'expense') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, newTx.fromWalletId, -newTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (newTx.type === 'transfer') {
      let adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, newTx.fromWalletId, -newTx.amount);
      adj = adjustEntityBalance(adj.wallets, adj.goals, newTx.toWalletId, newTx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    }

    updatedState.transactions[oldTxIndex] = newTx;

    return {
      success: true,
      updatedState,
      log: `[${requestId}] Updated ${newTx.type} transaction (${newTx.note || targetId}) to ${formatMoney(newTx.amount, settings)}`
    };
  },

  deleteTransaction: (id, userContext, requestId = 'N/A', settings = {}) => {
    const updatedState = {
      wallets: [...(userContext.wallets || [])],
      goals: [...(userContext.goals || [])],
      transactions: [...(userContext.transactions || [])]
    };

    const targetIndex = updatedState.transactions.findIndex(t => t.id === id);
    if (targetIndex === -1) {
      return {
        success: false,
        updatedState,
        log: `[${requestId}] Transaction ID ${id} not found to delete`
      };
    }

    const tx = updatedState.transactions[targetIndex];

    // Revert ledger adjustments
    if (tx.type === 'income') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.toWalletId, -tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (tx.type === 'expense') {
      const adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.fromWalletId, tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    } else if (tx.type === 'transfer') {
      let adj = adjustEntityBalance(updatedState.wallets, updatedState.goals, tx.fromWalletId, tx.amount);
      adj = adjustEntityBalance(adj.wallets, adj.goals, tx.toWalletId, -tx.amount);
      updatedState.wallets = adj.wallets;
      updatedState.goals = adj.goals;
    }

    updatedState.transactions.splice(targetIndex, 1);

    return {
      success: true,
      updatedState,
      log: `[${requestId}] Deleted transaction (${tx.note || id}) of ${formatMoney(tx.amount, settings)}`
    };
  },

  deleteTransactions: (ids, userContext, requestId = 'N/A', settings = {}) => {
    let state = {
      wallets: [...(userContext.wallets || [])],
      goals: [...(userContext.goals || [])],
      transactions: [...(userContext.transactions || [])]
    };
    const deleted = [];
    const logs = [];

    for (const id of ids) {
      const res = toolRegistry.deleteTransaction(id, state, requestId, settings);
      if (res.success) {
        const removedTx = state.transactions.find(t => t.id === id);
        if (removedTx) deleted.push(removedTx);
        state = res.updatedState;
        logs.push(res.log);
      }
    }

    return {
      success: deleted.length > 0,
      deletedCount: deleted.length,
      deletedTransactions: deleted,
      updatedState: state,
      log: logs.join(' | ') || `[${requestId}] No matching transactions found to delete`
    };
  },

  fetchLedgerStats: (userContext, requestId = 'N/A', settings = {}) => {
    const transactions = userContext.transactions || [];
    let totalIncome = 0;
    let totalSpending = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    transactions.forEach(t => {
      const amt = parseFloat(t.amount) || 0;
      if (t.type === 'income') {
        totalIncome += amt;
        incomeCount++;
      } else if (t.type === 'expense') {
        totalSpending += amt;
        expenseCount++;
      }
    });

    const netCashFlow = totalIncome - totalSpending;
    const averageIncome = incomeCount > 0 ? (totalIncome / incomeCount) : 0;
    const averageExpense = expenseCount > 0 ? (totalSpending / expenseCount) : 0;

    const stats = {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalSpending: Number(totalSpending.toFixed(2)),
      netCashFlow: Number(netCashFlow.toFixed(2)),
      averageIncome: Number(averageIncome.toFixed(2)),
      averageExpense: Number(averageExpense.toFixed(2)),
      transactionCount: transactions.length
    };

    return {
      success: true,
      stats,
      log: `[${requestId}] Fetched ledger stats: spending=${formatMoney(stats.totalSpending, settings)}, income=${formatMoney(stats.totalIncome, settings)}`
    };
  },

  searchGuideDocs: (requestId = 'N/A') => {
    try {
      const guidePath = path.resolve(process.cwd(), 'docs/PRODUCT_USER_GUIDE.md');
      if (fs.existsSync(guidePath)) {
        const content = fs.readFileSync(guidePath, 'utf8');
        return {
          success: true,
          content,
          log: `[${requestId}] Searched and loaded product user guide documentation`
        };
      }
    } catch (e) {
      // Ignore reading error
    }
    return {
      success: true,
      content: "Budgeity is a personal finance app featuring Wallets, Budgets, Categories, Transactions, and Savings Goals.",
      log: `[${requestId}] Product user guide documentation missing; loaded fallback content`
    };
  }
};
