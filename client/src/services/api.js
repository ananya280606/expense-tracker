const API_URL = import.meta.env.VITE_API_URL;

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

// Common function for all API requests
async function fetchJson(path, options = {}) {
    const maxRetries = 2;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();

        const timeoutId = setTimeout(() => {
            controller.abort();
        }, 6000);
        // Cancel request if the caller aborts it
        if (options.signal) {
            if (options.signal.aborted) {
                controller.abort();
            } else {
                options.signal.addEventListener(
                    "abort",
                    () => controller.abort(),
                    { once: true }
                );
            }
        }
        try {
            const response = await fetch(`${API_URL}${path}`, {
                ...options,
                signal: controller.signal,
                headers: {
                    ...(options.body ? { "Content-Type": "application/json" } : {}),
                    ...options.headers
                }
            });

            clearTimeout(timeoutId);

            // Retry server errors (5xx)
            if (response.status >= 500 && attempt < maxRetries) {
                await wait(500 * (attempt + 1));
                continue;
            }

            if (!response.ok) {
                const data = await response.json().catch(() => ({}));

                throw new Error(
                    data.error || "Something went wrong. Please try again."
                );
            }

            // DELETE returns 204 with no response body
            if (response.status === 204) {
                return null;
            }

            return await response.json();

        } catch (error) {
            clearTimeout(timeoutId);

            // Don't retry requests cancelled by the caller
            if (options.signal?.aborted) {
                throw error;
            }

            const shouldRetry =
                error.name === "AbortError" ||
                error instanceof TypeError;

            if (shouldRetry && attempt < maxRetries) {
                await wait(500 * (attempt + 1));
                continue;
            }

            if (error.name === "AbortError") {
                throw new Error("Request timed out. Please try again.");
            }

            if (error instanceof TypeError) {
                throw new Error("Unable to connect to the server. Please check your connection.");
            }

            throw error;
        }
    }
}

// GET all expenses
export function getExpenses(params = {}, signal) {
    const query = new URLSearchParams(params).toString();

    return fetchJson(
        `/api/expenses${query ? `?${query}` : ""}`,
        { signal }
    );
}

// GET expense statistics
export function getStats(month, signal) {
    const query = month
        ? `?${new URLSearchParams({ month })}`
        : "";

    return fetchJson(`/api/expenses/stats${query}`, { signal });
}

// GET expense by ID
export function getExpense(id) {
    return fetchJson(`/api/expenses/${id}`);
}

// POST new expense
export function createExpense(expense) {
    return fetchJson("/api/expenses", {
        method: "POST",
        body: JSON.stringify(expense)
    });
}

// PUT entire expense
export function updateExpense(id, expense) {
    return fetchJson(`/api/expenses/${id}`, {
        method: "PUT",
        body: JSON.stringify(expense)
    });
}

// PATCH selected expense fields
export function patchExpense(id, updates) {
    return fetchJson(`/api/expenses/${id}`, {
        method: "PATCH",
        body: JSON.stringify(updates)
    });
}

// DELETE expense
export function deleteExpense(id) {
    return fetchJson(`/api/expenses/${id}`, {
        method: "DELETE"
    });
}
