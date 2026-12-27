import "./style.css";

import {
    getState,
    subscribe,
    loadExpenses,
    addExpense,
    editExpense,
    removeExpense,
    updateExpenseFields
} from "./store/expenseStore.js";

import {
    renderSummary,
    renderExpenses,
    renderCategories
} from "./ui/render.js";

import { debounce, throttle } from "./utils/helpers.js";

const form = document.querySelector("#expense-form");
const titleInput = document.querySelector("#title");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const noteInput = document.querySelector("#note");
const expenseIdInput = document.querySelector("#expense-id");
const saveButton = document.querySelector("#save-button");
const cancelButton = document.querySelector("#cancel-edit");
const statusMessage = document.querySelector("#status-message");
const toast = document.querySelector("#toast");

let currentFilters = {};
let pendingDeleteTimer = null;
let toastTimer = null;

// Theme toggle
const themeToggle = document.querySelector("#theme-toggle");
const themeIcon = document.querySelector("#theme-icon");
const themeLabel = document.querySelector("#theme-label");

function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;

    const isDark = theme === "dark";

    themeIcon.textContent = isDark ? "☀️" : "🌙";
    themeLabel.textContent = isDark ? "Light mode" : "Dark mode";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.title = isDark
        ? "Switch to light mode"
        : "Switch to dark mode";

    document.querySelector('meta[name="theme-color"]')
        .setAttribute("content", isDark ? "#191a2a" : "#f5f6fc");
}

// Restore saved theme
const savedTheme = localStorage.getItem("expense-tracker-theme");
applyTheme(savedTheme === "dark" ? "dark" : "light");

// Switch theme
themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    const newTheme = currentTheme === "dark" ? "light" : "dark";

    localStorage.setItem("expense-tracker-theme", newTheme);
    applyTheme(newTheme);
});

let searchController = null;

// Render data whenever the store changes
subscribe((state) => {
    renderSummary(state.stats);
    renderExpenses(state.expenses);
    renderCategories(state.stats?.byCategory);
});

// Load expenses from the backend
async function loadData(filters = currentFilters) {
    currentFilters = { ...filters };

    // Cancel the previous request
    if (searchController) {
        searchController.abort();
    }

    searchController = new AbortController();
    const signal = searchController.signal;

    statusMessage.textContent = "Loading expenses...";

    try {
        await loadExpenses(currentFilters, signal);

        if (!signal.aborted) {
            statusMessage.textContent = "";
        }
    } catch (error) {
        if (error.name === "AbortError") {
            return;
        }

        statusMessage.textContent = error.message;
    }
}

// Show a message at the bottom of the page
function showToast(message, action) {
    clearTimeout(toastTimer);

    toast.replaceChildren();

    const text = document.createElement("span");
    text.textContent = message;
    toast.append(text);

    if (action) {
        const button = document.createElement("button");
        button.textContent = action.label;
        button.style.marginLeft = "12px";
        button.addEventListener("click", action.callback);
        toast.append(button);
    }

    toast.style.display = "block";

    toastTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 5000);
}

// Reset the form after adding or editing
function resetForm() {
    form.reset();
    expenseIdInput.value = "";
    document.querySelector("#form-heading").textContent = "Add Expense";
    saveButton.textContent = "Add Expense";
    cancelButton.hidden = true;
    dateInput.max = new Date().toISOString().split("T")[0];
    dateInput.value = dateInput.max;
}

// Add or update an expense
form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!form.reportValidity()) {
        return;
    }

    const expense = {
        title: titleInput.value.trim(),
        amount: Number(amountInput.value),
        category: categoryInput.value,
        date: dateInput.value,
        note: noteInput.value.trim()
    };

    const id = expenseIdInput.value;

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {
        if (id) {
            await editExpense(id, expense);
            showToast("Expense updated successfully.");
        } else {
            await addExpense(expense);
            showToast("Expense added successfully.");
        }

        resetForm();
        await loadData();
    } catch (error) {
        showToast(error.message);
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = expenseIdInput.value
            ? "Update Expense"
            : "Add Expense";
    }
});

// Cancel editing
cancelButton.addEventListener("click", resetForm);

// Handle Edit and Delete buttons
document.querySelector("#expense-list").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

   if (action === "edit-amount") {
    const expense = getState().expenses.find((item) => item.id === id);

    if (!expense) {
        return;
    }

    const input = document.createElement("input");
    input.type = "number";
    input.min = "0.01";
    input.step = "0.01";
    input.value = expense.amount;
    input.dataset.editAmount = id;

    button.replaceWith(input);
    input.focus();
    input.select();
}
    if (action === "edit") {
        const expense = getState().expenses.find((item) => item.id === id);

        if (!expense) {
            return;
        }

        expenseIdInput.value = expense.id;
        titleInput.value = expense.title;
        amountInput.value = expense.amount;
        categoryInput.value = expense.category;
        dateInput.value = expense.date;
        noteInput.value = expense.note || "";

        document.querySelector("#form-heading").textContent = "Edit Expense";
        saveButton.textContent = "Update Expense";
        cancelButton.hidden = false;

        form.scrollIntoView({ behavior: "smooth" });
        titleInput.focus();
    }

    if (action === "delete") {
        if (pendingDeleteTimer) {
            clearTimeout(pendingDeleteTimer);
        }

        const state = getState();
        const expense = state.expenses.find((item) => item.id === id);

        if (!expense) {
            return;
        }

        showToast(`"${expense.title}" will be deleted.`, {
            label: "Undo",
            callback: () => {
                clearTimeout(pendingDeleteTimer);
                pendingDeleteTimer = null;
                showToast("Deletion cancelled.");
            }
        });

        // Wait five seconds before deleting
        pendingDeleteTimer = setTimeout(async () => {
            try {
                await removeExpense(id);
                await loadData();
                showToast("Expense deleted.");
            } catch (error) {
                showToast(error.message);
            }

            pendingDeleteTimer = null;
        }, 5000);
    }
});

// Handle Enter and Escape for inline amount editing
document.querySelector("#expense-list").addEventListener("keydown", async (event) => {
    const input = event.target;

    if (!input.matches("input[data-edit-amount]")) return;

    const id = Number(input.dataset.editAmount);

    // Cancel editing
    if (event.key === "Escape") {
        renderExpenses(getState().expenses);
        return;
    }

    // Save the updated amount
    if (event.key === "Enter") {
        const amount = Number(input.value);

        if (
            !Number.isFinite(amount) ||
            amount <= 0 ||
            !/^\d+(\.\d{1,2})?$/.test(input.value)
        ) {
            showToast("Enter a valid amount (up to 2 decimal places).");
            return;
        }

        input.disabled = true;

        try {
            await updateExpenseFields(id, { amount });
            showToast("Amount updated successfully.");
            await loadData();
        } catch (error) {
            showToast(error.message);
            renderExpenses(getState().expenses);
        }
    }
});

// Search after the user stops typing
const searchExpenses = debounce(() => {
    loadData({
        ...currentFilters,
        search: document.querySelector("#search").value.trim()
    });
}, 300);

document.querySelector("#search").addEventListener("input", searchExpenses);

// Apply category filter
document.querySelector("#filter-category").addEventListener("change", (event) => {
    loadData({
        ...currentFilters,
        category: event.target.value
    });
});

// Apply month filter
document.querySelector("#filter-month").addEventListener("change", (event) => {
    loadData({
        ...currentFilters,
        month: event.target.value
    });
});

// Apply sorting
document.querySelector("#sort").addEventListener("change", (event) => {
    loadData({
        ...currentFilters,
        sort: event.target.value
    });
});

// Back to top button
const backToTop = document.querySelector("#back-to-top");

const handleScroll = throttle(() => {
    backToTop.hidden = window.scrollY < 300;
}, 200);

window.addEventListener("scroll", handleScroll);

backToTop.addEventListener("click", () => {
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

// Set today's date as the default date
resetForm();

// Load initial data
loadData();
