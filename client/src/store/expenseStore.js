import {
    getExpenses,
    getStats,
    createExpense,
    updateExpense,
    patchExpense,
    deleteExpense
} from "../services/api.js";

let expenses = [];
let stats = null;

const listeners = new Set();

// Get the current expense data
export function getState() {
    return {
        expenses,
        stats
    };
}

// Notify UI whenever data changes
function notify() {
    listeners.forEach((listener) => listener(getState()));
}

// Subscribe to store updates
export function subscribe(listener) {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
}

// Load expenses and statistics together
export async function loadExpenses(params = {}, signal) {
    const [expenseData, statsData] = await Promise.all([
        getExpenses(params, signal),
        getStats(params.month, signal)
    ]);

    // Ignore results if this request was cancelled
    if (signal?.aborted) {
        return getState();
    }

    expenses = expenseData;
    stats = statsData;

    notify();

    return getState();
}

// Add an expense
export async function addExpense(expense) {
    const newExpense = await createExpense(expense);

    await loadExpenses();

    return newExpense;
}

// Edit an entire expense
export async function editExpense(id, expense) {
    const updatedExpense = await updateExpense(id, expense);

    await loadExpenses();

    return updatedExpense;
}

// Update selected expense fields
export async function updateExpenseFields(id, updates) {
    const updatedExpense = await patchExpense(id, updates);

    await loadExpenses();

    return updatedExpense;
}

// Delete an expense
export async function removeExpense(id) {
    await deleteExpense(id);

    await loadExpenses();

    return true;
}

