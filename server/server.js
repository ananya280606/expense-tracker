import express from "express";
import cors from "cors";
import { readFile, writeFile } from "node:fs/promises";

const app = express();

const PORT = process.env.PORT ?? 3000;
const DATA_FILE = new URL("./data/expenses.json", import.meta.url);

// Middleware
app.use(cors());
app.use(express.json());

// Read expenses from JSON file
async function readExpenses() {
    const data = await readFile(DATA_FILE, "utf-8");
    return JSON.parse(data);
}

// Write expenses to JSON file
async function writeExpenses(expenses) {
    await writeFile(
        DATA_FILE,
        JSON.stringify(expenses, null, 2)
    );
}

// Health check
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Expense Tracker API is running"
    });
});

// Get all expenses with filtering, searching and sorting
app.get("/api/expenses", async (req, res, next) => {
    try {
        const { category, month, search, sort } = req.query;

        let expenses = await readExpenses();

        // Filter by category
        if (category) {
            expenses = expenses.filter(
                (expense) => expense.category === category
            );
        }

        // Filter by month
        if (month) {
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                return res.status(400).json({
                    error: "Invalid month format. Use YYYY-MM"
                });
            }

            expenses = expenses.filter(
                (expense) => expense.date.startsWith(month)
            );
        }

        // Search by title or note
        if (search) {
            const keyword = search.toLowerCase();

            expenses = expenses.filter(
                (expense) =>
                    expense.title.toLowerCase().includes(keyword) ||
                    (expense.note ?? "").toLowerCase().includes(keyword)
            );
        }

        // Validate sorting option
        if (sort && !["date", "amount"].includes(sort)) {
            return res.status(400).json({
                error: "Sort must be date or amount"
            });
        }

        // Sort expenses
        if (sort === "amount") {
            expenses.sort((a, b) => b.amount - a.amount);
        } else {
            expenses.sort(
                (a, b) => b.date.localeCompare(a.date)
            );
        }

        res.status(200).json(expenses);

    } catch (error) {
        next(error);
    }
});

// Get expense statistics
app.get("/api/expenses/stats", async (req, res, next) => {
    try {
        const { month } = req.query;

        let expenses = await readExpenses();

        // Filter by month
        if (month) {
            if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                return res.status(400).json({
                    error: "Invalid month format. Use YYYY-MM"
                });
            }

            expenses = expenses.filter(
                (expense) => expense.date.startsWith(month)
            );
        }

        // Calculate total spending
        const total = expenses.reduce(
            (sum, expense) => sum + expense.amount,
            0
        );

        // Calculate number of expenses
        const count = expenses.length;

        // Find highest expense
        const highest = expenses.reduce(
            (max, expense) =>
                expense.amount > (max?.amount ?? 0) ? expense : max,
            null
        );

        // Calculate category-wise spending
        const byCategory = expenses.reduce((result, expense) => {
            result[expense.category] =
                (result[expense.category] ?? 0) + expense.amount;

            return result;
        }, {});

        res.status(200).json({
            total,
            count,
            highest,
            byCategory
        });

    } catch (error) {
        next(error);
    }
});

// Get expense by ID
app.get("/api/expenses/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID"
            });
        }

        const expenses = await readExpenses();

        const expense = expenses.find(
            (item) => item.id === id
        );

        if (!expense) {
            return res.status(404).json({
                error: "Expense not found"
            });
        }

        res.status(200).json(expense);

    } catch (error) {
        next(error);
    }
});
//post route

app.post("/api/expenses", async (req, res, next) => {
    try {
        const { title, amount, category, date, note = "" } = req.body ?? {};

        const expenses = await readExpenses();

        // Validate title
        if (
            typeof title !== "string" ||
            title.trim().length < 1 ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                error: "Title must be between 1 and 100 characters"
            });
        }

        // Validate amount
        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            Math.round(amount * 100) !== amount * 100
        ) {
            return res.status(400).json({
                error: "Amount must be positive and have at most 2 decimal places"
            });
        }

        // Validate category
        const validCategories = [
            "food", "travel", "study", "bills", "fun", "other"
        ];

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                error: "Invalid category"
            });
        }

        // Validate date
        const today = new Date().toISOString().slice(0, 10);
        const parsedDate = typeof date === "string"
            ? new Date(`${date}T00:00:00.000Z`)
            : null;

        const validDate =
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            !Number.isNaN(parsedDate?.getTime()) &&
            parsedDate.toISOString().slice(0, 10) === date;

        if (!validDate || date > today) {
            return res.status(400).json({
                error: "Date must be a valid date and cannot be in the future"
            });
        }

        // Validate note
        if (typeof note !== "string" || note.length > 200) {
            return res.status(400).json({
                error: "Note must be a string with at most 200 characters"
            });
        }

        const cleanTitle = title.trim();

        // Check duplicate expense
        const duplicate = expenses.find(
            (expense) =>
                expense.title.toLowerCase() === cleanTitle.toLowerCase() &&
                expense.date === date &&
                expense.amount === amount
        );

        if (duplicate) {
            return res.status(409).json({
                error: "This expense already exists"
            });
        }

        // Generate ID
        const id = expenses.length > 0
            ? Math.max(...expenses.map((expense) => expense.id)) + 1
            : 1;

        const newExpense = {
            id,
            title: cleanTitle,
            amount,
            category,
            date,
            note: note.trim()
        };

        expenses.push(newExpense);

        await writeExpenses(expenses);

        res
            .status(201)
            .location(`/api/expenses/${id}`)
            .json(newExpense);

    } catch (error) {
        next(error);
    }
});
//put route

// Update an entire expense
app.put("/api/expenses/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID"
            });
        }

        const expenses = await readExpenses();

        const index = expenses.findIndex(
            (expense) => expense.id === id
        );

        if (index === -1) {
            return res.status(404).json({
                error: "Expense not found"
            });
        }

        const { title, amount, category, date, note = "" } = req.body ?? {};

        const validCategories = [
            "food", "travel", "study", "bills", "fun", "other"
        ];

        if (
            typeof title !== "string" ||
            title.trim().length < 1 ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                error: "Title must be between 1 and 100 characters"
            });
        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            Math.round(amount * 100) !== amount * 100
        ) {
            return res.status(400).json({
                error: "Amount must be positive and have at most 2 decimal places"
            });
        }

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                error: "Invalid category"
            });
        }

        const today = new Date().toISOString().slice(0, 10);
        const parsedDate = typeof date === "string"
            ? new Date(`${date}T00:00:00.000Z`)
            : null;

        const validDate =
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            !Number.isNaN(parsedDate?.getTime()) &&
            parsedDate.toISOString().slice(0, 10) === date;

        if (!validDate || date > today) {
            return res.status(400).json({
                error: "Date must be a valid date and cannot be in the future"
            });
        }

        if (typeof note !== "string" || note.length > 200) {
            return res.status(400).json({
                error: "Note must be a string with at most 200 characters"
            });
        }

        const cleanTitle = title.trim();

        const duplicate = expenses.find(
            (expense) =>
                expense.id !== id &&
                expense.title.toLowerCase() === cleanTitle.toLowerCase() &&
                expense.date === date &&
                expense.amount === amount
        );

        if (duplicate) {
            return res.status(409).json({
                error: "This expense already exists"
            });
        }

        const updatedExpense = {
            id,
            title: cleanTitle,
            amount,
            category,
            date,
            note: note.trim()
        };

        expenses[index] = updatedExpense;

        await writeExpenses(expenses);

        res.status(200).json(updatedExpense);

    } catch (error) {
        next(error);
    }
});

//patch route

// Update selected fields of an expense
app.patch("/api/expenses/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID"
            });
        }

        const expenses = await readExpenses();

        const index = expenses.findIndex(
            (expense) => expense.id === id
        );

        if (index === -1) {
            return res.status(404).json({
                error: "Expense not found"
            });
        }

        const allowedFields = [
            "title", "amount", "category", "date", "note"
        ];

        const updates = req.body ?? {};
        const updateKeys = Object.keys(updates);

        if (
            updateKeys.length === 0 ||
            updateKeys.some((key) => !allowedFields.includes(key))
        ) {
            return res.status(400).json({
                error: "Provide valid expense fields to update"
            });
        }

        const updatedExpense = {
            ...expenses[index],
            ...updates
        };

        const {
            title,
            amount,
            category,
            date,
            note = ""
        } = updatedExpense;

        const validCategories = [
            "food", "travel", "study", "bills", "fun", "other"
        ];

        if (
            typeof title !== "string" ||
            title.trim().length < 1 ||
            title.trim().length > 100
        ) {
            return res.status(400).json({
                error: "Title must be between 1 and 100 characters"
            });
        }

        if (
            typeof amount !== "number" ||
            !Number.isFinite(amount) ||
            amount <= 0 ||
            Math.round(amount * 100) !== amount * 100
        ) {
            return res.status(400).json({
                error: "Amount must be positive and have at most 2 decimal places"
            });
        }

        if (!validCategories.includes(category)) {
            return res.status(400).json({
                error: "Invalid category"
            });
        }

        const today = new Date().toISOString().slice(0, 10);
        const parsedDate = typeof date === "string"
            ? new Date(`${date}T00:00:00.000Z`)
            : null;

        const validDate =
            typeof date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(date) &&
            !Number.isNaN(parsedDate?.getTime()) &&
            parsedDate.toISOString().slice(0, 10) === date;

        if (!validDate || date > today) {
            return res.status(400).json({
                error: "Date must be a valid date and cannot be in the future"
            });
        }

        if (typeof note !== "string" || note.length > 200) {
            return res.status(400).json({
                error: "Note must be a string with at most 200 characters"
            });
        }

        const cleanTitle = title.trim();

        const duplicate = expenses.find(
            (expense) =>
                expense.id !== id &&
                expense.title.toLowerCase() === cleanTitle.toLowerCase() &&
                expense.date === date &&
                expense.amount === amount
        );

        if (duplicate) {
            return res.status(409).json({
                error: "This expense already exists"
            });
        }

        updatedExpense.title = cleanTitle;
        updatedExpense.note = note.trim();

        expenses[index] = updatedExpense;

        await writeExpenses(expenses);

        res.status(200).json(updatedExpense);

    } catch (error) {
        next(error);
    }
});

// Delete an expense

// Delete an expense
app.delete("/api/expenses/:id", async (req, res, next) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                error: "Invalid expense ID"
            });
        }

        const expenses = await readExpenses();

        const index = expenses.findIndex(
            (expense) => expense.id === id
        );

        if (index === -1) {
            return res.status(404).json({
                error: "Expense not found"
            });
        }

        expenses.splice(index, 1);

        await writeExpenses(expenses);

        res.status(204).send();

    } catch (error) {
        next(error);
    }
});
//JSON 404 handler
// Handle unknown routes
app.use((req, res) => {
    res.status(404).json({
        error: "Route not found"
    });
});
// Error handling middleware

app.use((error, req, res, next) => {
    console.error(error);

    if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
        return res.status(400).json({
            error: "Invalid JSON format"
        });
    }

    res.status(500).json({
        error: "Internal server error"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
