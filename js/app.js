/**
 * Expense & Budget Visualizer
 * js/app.js — all application logic lives here
 */

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const VALID_CATEGORIES = ['Food', 'Transport', 'Fun'];

// ---------------------------------------------------------------------------
// Validator
// ---------------------------------------------------------------------------

/**
 * Validates form input data before adding a transaction.
 *
 * @param {{ name: string, amount: number, category: string }} formData
 * @returns {{ valid: true } | { valid: false, errors: { name?: string, amount?: string, category?: string } }}
 */
export function validate(formData) {
  const { name, amount, category } = formData;
  const errors = {};

  // name must be a non-empty string after trimming whitespace
  if (typeof name !== 'string' || name.trim() === '') {
    errors.name = 'Item name is required and cannot be blank.';
  }

  // amount must be a finite number greater than zero
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be a positive number greater than zero.';
  }

  // category must be one of the predefined valid options
  if (!VALID_CATEGORIES.includes(category)) {
    errors.category = `Category must be one of: ${VALID_CATEGORIES.join(', ')}.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true };
}

// ---------------------------------------------------------------------------
// Storage Module
// ---------------------------------------------------------------------------

const STORAGE_KEY = 'expense_transactions';

/**
 * Serializes the transactions array to JSON and writes it to localStorage.
 * Logs a warning and alerts the user if the write fails (e.g. quota exceeded).
 *
 * @param {Array<{ id: string, name: string, amount: number, category: string }>} transactions
 */
export function saveToStorage(transactions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (err) {
    console.warn('saveToStorage: failed to write to localStorage.', err);
    alert('Unable to save your data. Storage may be full.');
  }
}

/**
 * Reads the transactions array from localStorage.
 * Returns an empty array if the key is missing or the stored value is not valid JSON.
 *
 * @returns {Array<{ id: string, name: string, amount: number, category: string }>}
 */
export function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw === null) {
    return [];
  }
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.warn('loadFromStorage: failed to parse JSON from localStorage.', err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/**
 * In-memory transactions array. Initialized empty; populated by loadFromStorage()
 * at app startup (see init() in the initialization section).
 *
 * @type {Array<{ id: string, name: string, amount: number, category: string }>}
 */
export let transactions = [];

/**
 * Adds a new transaction to the in-memory state, persists it to storage,
 * and triggers a full UI re-render.
 *
 * @param {{ name: string, amount: number, category: string }} data
 */
export function addTransaction(data) {
  const transaction = {
    id: crypto.randomUUID(),
    name: data.name,
    amount: data.amount,
    category: data.category,
  };

  transactions.push(transaction);
  saveToStorage(transactions);
  renderAll();
}

/**
 * Removes the transaction with the given ID from the in-memory state,
 * persists the updated list to storage, and triggers a full UI re-render.
 * If no transaction with the given ID exists, this is a no-op and a
 * console warning is logged.
 *
 * @param {string} id - The UUID of the transaction to delete.
 */
export function deleteTransaction(id) {
  const index = transactions.findIndex((t) => t.id === id);

  if (index === -1) {
    console.warn(`deleteTransaction: no transaction found with id "${id}". No changes made.`);
    return;
  }

  transactions = transactions.filter((t) => t.id !== id);
  saveToStorage(transactions);
  renderAll();
}

// ---------------------------------------------------------------------------
// Pure computation helpers
// ---------------------------------------------------------------------------

/**
 * Returns the sum of all `amount` fields in the transactions array.
 * Returns 0 for an empty array.
 *
 * @param {Array<{ id: string, name: string, amount: number, category: string }>} transactions
 * @returns {number}
 */
export function calculateTotal(transactions) {
  return transactions.reduce((sum, t) => sum + t.amount, 0);
}

/**
 * Returns the total amount spent per category across all transactions.
 * Each category defaults to 0 if no transactions belong to it.
 *
 * @param {Array<{ id: string, name: string, amount: number, category: string }>} transactions
 * @returns {{ Food: number, Transport: number, Fun: number }}
 */
export function aggregateByCategory(transactions) {
  const totals = { Food: 0, Transport: 0, Fun: 0 };

  for (const t of transactions) {
    if (Object.prototype.hasOwnProperty.call(totals, t.category)) {
      totals[t.category] += t.amount;
    }
  }

  return totals;
}

// ---------------------------------------------------------------------------
// Render functions
// ---------------------------------------------------------------------------

/**
 * Currency formatter using the browser's Intl.NumberFormat API.
 * Produces output like "$12.50".
 */
const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/**
 * Module-level Chart.js instance. Null until first call to renderChart()
 * with at least one transaction present.
 *
 * @type {import('chart.js').Chart | null}
 */
let chartInstance = null;

/**
 * Clears and rebuilds the #transaction-list DOM element from the in-memory
 * `transactions` array.
 *
 * - Each row displays: name, amount (currency-formatted), category, and a
 *   delete button carrying a `data-id` attribute.
 * - When the list is empty, an empty-state message is shown instead.
 * - Delete buttons are wired to `deleteTransaction(id)` via event delegation
 *   on the container so that newly-added rows are always covered.
 */
export function renderTransactionList() {
  const list = document.getElementById('transaction-list');
  if (!list) return;

  // Clear current content
  list.innerHTML = '';

  if (transactions.length === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.id = 'empty-state';
    emptyMsg.textContent = 'No transactions yet. Add one above to get started.';
    list.appendChild(emptyMsg);
    return;
  }

  // Build one row per transaction
  transactions.forEach((t) => {
    const row = document.createElement('div');
    row.className = 'transaction-item';
    row.setAttribute('role', 'listitem');
    row.dataset.id = t.id;

    const nameEl = document.createElement('span');
    nameEl.className = 'transaction-name';
    nameEl.textContent = t.name;

    const amountEl = document.createElement('span');
    amountEl.className = 'transaction-amount';
    amountEl.textContent = currencyFormatter.format(t.amount);

    const categoryEl = document.createElement('span');
    const categoryClass = `category--${t.category.toLowerCase()}`;
    categoryEl.className = `transaction-category ${categoryClass}`;
    categoryEl.textContent = t.category;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Delete';
    deleteBtn.dataset.id = t.id;
    deleteBtn.setAttribute('aria-label', `Delete transaction: ${t.name}`);

    row.appendChild(nameEl);
    row.appendChild(amountEl);
    row.appendChild(categoryEl);
    row.appendChild(deleteBtn);

    list.appendChild(row);
  });

  // Event delegation: one listener on the container handles all delete buttons.
  // Re-attach each render by replacing the node (clone removes old listeners).
  list.onclick = (event) => {
    const btn = event.target.closest('.delete-btn');
    if (btn && btn.dataset.id) {
      deleteTransaction(btn.dataset.id);
    }
  };
}

/**
 * Reads the current total from `calculateTotal` and updates the text content
 * of the `#balance-display` element, formatted as currency (e.g. "$125.50").
 * Requirements: 3.9, 3.10
 */
export function renderBalanceDisplay() {
  const display = document.getElementById('balance-display');
  if (!display) return;

  const total = calculateTotal(transactions);
  display.textContent = currencyFormatter.format(total);
}

/**
 * Renders the pie chart of spending by category using Chart.js.
 *
 * - When no transactions exist: hides the canvas, shows the empty-state message,
 *   and destroys any existing chart instance to avoid memory leaks.
 * - When transactions exist: shows the canvas, hides the empty-state message,
 *   and either creates a new Chart instance (first call) or updates the existing
 *   one in place (subsequent calls) via chart.update().
 *
 * Requirements: 4.11, 4.12, 4.13, 6.20
 */
export function renderChart() {
  const canvas = document.getElementById('expense-chart');
  const emptyState = document.getElementById('chart-empty-state');

  // Guard: return early if running outside a browser DOM (e.g. test environment)
  if (!canvas || !emptyState) return;

  if (transactions.length === 0) {
    // Hide chart, show empty-state message
    canvas.style.display = 'none';
    emptyState.style.display = '';

    // Destroy the chart instance so Chart.js doesn't accumulate hidden instances
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    return;
  }

  // Transactions exist — show chart, hide empty-state message
  canvas.style.display = '';
  emptyState.style.display = 'none';

  const totals = aggregateByCategory(transactions);
  const labels = ['Food', 'Transport', 'Fun'];
  const data = [totals.Food, totals.Transport, totals.Fun];

  if (!chartInstance) {
    // First call: create a new Chart instance
    chartInstance = new Chart(canvas, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data,
          backgroundColor: ['#ff0073ff', '#0055ffff', '#ff0000ff'],
        }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' },
        },
      },
    });
  } else {
    // Subsequent calls: update data in place and re-render
    chartInstance.data.datasets[0].data = data;
    chartInstance.data.labels = labels;
    chartInstance.update();
  }
}

/**
 * Re-renders all UI sections from the current in-memory `transactions` state.
 * Called after every state mutation (add, delete, load).
 */
export function renderAll() {
  renderTransactionList();
  renderBalanceDisplay();
  renderChart();
}

// ---------------------------------------------------------------------------
// Theme (Dark / Light Mode)
// ---------------------------------------------------------------------------

const THEME_STORAGE_KEY = 'expense_theme';

/**
 * Applies the saved theme on load and wires the toggle button.
 * Theme is stored in localStorage as 'dark' or 'light'.
 * The active theme is expressed by toggling the 'dark' class on <body>.
 */
export function initTheme() {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = saved ? saved === 'dark' : prefersDark;

  if (isDark) document.body.classList.add('dark');
  updateToggleButton(isDark);

  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const nowDark = document.body.classList.toggle('dark');
    localStorage.setItem(THEME_STORAGE_KEY, nowDark ? 'dark' : 'light');
    updateToggleButton(nowDark);
  });
}

/**
 * Updates the toggle button label and aria-label to reflect the current theme.
 * @param {boolean} isDark
 */
function updateToggleButton(isDark) {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;
  if (isDark) {
    btn.innerHTML = '<span aria-hidden="true">☀️</span> Light Mode';
    btn.setAttribute('aria-label', 'Switch to light mode');
  } else {
    btn.innerHTML = '<span aria-hidden="true">🌙</span> Dark Mode';
    btn.setAttribute('aria-label', 'Switch to dark mode');
  }
}

// ---------------------------------------------------------------------------
// Initialization
// ---------------------------------------------------------------------------

/**
 * Bootstraps the application:
 *  1. Loads persisted transactions from localStorage into the in-memory state.
 *  2. Renders the full UI from that initial state.
 *  3. Attaches the form submit event listener.
 *
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 5.14
 */
export function init() {
  // Apply saved theme before anything renders
  initTheme();

  // Restore persisted state
  transactions = loadFromStorage();
  renderAll();

  // -------------------------------------------------------------------------
  // Form submit handler
  // -------------------------------------------------------------------------
  const form = document.getElementById('expense-form');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    // Read raw field values
    const nameValue = document.getElementById('item-name').value;
    const amountRaw = document.getElementById('amount').value;
    const categoryValue = document.getElementById('category').value;

    // Convert amount to a number for validation
    const amountValue = amountRaw === '' ? NaN : Number(amountRaw);

    // Run validation
    const result = validate({ name: nameValue, amount: amountValue, category: categoryValue });

    // Helper: set or clear a single error span
    const setError = (id, message) => {
      const span = document.getElementById(id);
      if (span) span.textContent = message;
    };

    if (!result.valid) {
      // Display per-field inline errors; do NOT reset the form
      setError('name-error',     result.errors.name     ?? '');
      setError('amount-error',   result.errors.amount   ?? '');
      setError('category-error', result.errors.category ?? '');
      return;
    }

    // All fields valid — clear any lingering error messages
    setError('name-error',     '');
    setError('amount-error',   '');
    setError('category-error', '');

    // Persist the new transaction and re-render
    addTransaction({ name: nameValue.trim(), amount: amountValue, category: categoryValue });

    // Reset form fields to their default empty state
    form.reset();
  });
}

// Run init when the DOM is ready (handles both deferred and inline script loading)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
