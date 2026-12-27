const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
});

export function renderSummary(stats) {
    document.querySelector("#total-spent").textContent =
        currency.format(stats?.total ?? 0);

    document.querySelector("#expense-count").textContent =
        stats?.count ?? 0;

    const highest = stats?.highest;

    document.querySelector("#highest-expense").textContent =
        highest
            ? currency.format(highest.amount)
            : currency.format(0);
}

export function renderExpenses(expenses) {
    const list = document.querySelector("#expense-list");
    list.replaceChildren();

    if (expenses.length === 0) {
        const message = document.createElement("p");
        message.textContent = "No expenses found.";
        list.append(message);
        return;
    }

    expenses.forEach((expense) => {
        const item = document.createElement("article");
        item.className = "expense-item";

        const info = document.createElement("div");
        info.className = "expense-info";

        const title = document.createElement("h3");
        title.textContent = expense.title;

        const details = document.createElement("p");
        details.textContent =
            `${expense.category} · ${expense.date}`;

        const amount = document.createElement("button");
        amount.type = "button";
        amount.className = "amount-button";
        amount.textContent = currency.format(expense.amount);
        amount.dataset.action = "edit-amount";
        amount.dataset.id = expense.id;

        const note = document.createElement("p");
        note.textContent = expense.note || "";

        info.append(title, details, amount, note);
        const actions = document.createElement("div");
        actions.className = "expense-actions";

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.dataset.action = "edit";
        editButton.dataset.id = expense.id;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = expense.id;

        actions.append(editButton, deleteButton);
        item.append(info, actions);
        list.append(item);
    });
}

export function renderCategories(byCategory = {}) {
    const container = document.querySelector("#category-summary");
    container.replaceChildren();

    const categories = Object.entries(byCategory);

    if (categories.length === 0) {
        container.textContent = "No category data available.";
        return;
    }

    const highestAmount = Math.max(
        ...categories.map(([, amount]) => amount),
        1
    );

    categories.forEach(([category, amount]) => {
        const row = document.createElement("div");
        row.className = "category-row";

        const label = document.createElement("div");
        label.className = "category-label";

        const name = document.createElement("span");
        name.textContent = category;

        const value = document.createElement("span");
        value.textContent = currency.format(amount);

        label.append(name, value);

        const bar = document.createElement("div");
        bar.className = "category-bar";

        const fill = document.createElement("div");
        fill.className = "category-fill";
        fill.style.width = `${(amount / highestAmount) * 100}%`;

        bar.append(fill);
        row.append(label, bar);
        container.append(row);
    });
}
