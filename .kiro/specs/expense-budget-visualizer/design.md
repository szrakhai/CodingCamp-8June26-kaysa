# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a single-page client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to record personal expense transactions, view them in a list, see a running total balance, and visualize spending by category via a pie chart. All data is persisted to the browser's Local Storage — no backend required.

The architecture is intentionally simple: one HTML file, one CSS file, one JavaScript module, and Chart.js loaded from a CDN. The app renders entirely in the browser and requires no build tooling or server runtime.

---

## Architecture

The app follows a **unidirectional data flow** pattern:

```
User Action → State Mutation → Persist to Storage → Re-render UI
```

All UI components read from a single in-memory state array (`transactions[]`). Any action that modifies state (add, delete, load) triggers a full re-render of all dependent UI sections. This keeps logic simple and avoids out-of-sync view states.

```mermaid
flowchart TD
    A[User submits form] --> B[Validator.validate]
    B -- valid --> C[State: add transaction]
    B -- invalid --> D[Show inline error]
    C --> E[Storage.save]
    E --> F[render: TransactionList]
    F --> G[render: BalanceDisplay]
    G --> H[render: Chart]

    I[User clicks delete] --> J[State: remove transaction]
    J --> E

    K[App loads] --> L[Storage.load]
    L --> C2[State: restore transactions]
    C2 --> F
```

### File Structure

```
/
├── index.html
├── css/
│   └── styles.css
└── js/
    └── app.js
```

All logic lives in `js/app.js`. The HTML file provides the DOM skeleton. `css/styles.css` handles all visual styling.

---

## Components and Interfaces

### 1. Input_Form

The HTML `<form>` element with three fields and a submit button.

- **Item Name**: `<input type="text">` — required, non-empty after trimming
- **Amount**: `<input type="number">` — required, positive number
- **Category**: `<select>` — options: Food, Transport, Fun

**Behavior**:
- On submit: call `Validator.validate(formData)` before processing
- On valid: call `addTransaction(data)`, then reset form
- On invalid: display inline error messages near the relevant field; do not reset

### 2. Validator

A pure logic module responsible for checking form input.

```javascript
// Returns { valid: true } or { valid: false, errors: { name?, amount?, category? } }
function validate(formData) { ... }
```

Rules:
- `name`: must be a non-empty string after trimming whitespace
- `amount`: must be a finite positive number (> 0)
- `category`: must be one of `['Food', 'Transport', 'Fun']`

### 3. Transaction_List

Renders the list of transactions from the in-memory state array.

- Renders one row per transaction: name, amount (formatted as currency), category
- Each row has a delete button with a `data-id` attribute
- List is wrapped in a scrollable `<div>` container (max-height + overflow-y: scroll)
- Empty state: shows a placeholder message when no transactions exist

### 4. Balance_Display

A single `<span>` or `<p>` element that shows the sum of all transaction amounts.

- Computed by `calculateTotal(transactions)` — a pure function that sums all amounts
- Formatted as currency (e.g., `$125.50`)
- Updated every time state changes

### 5. Chart (Pie Chart)

Uses Chart.js to render a pie chart showing category totals.

- Driven by `aggregateByCategory(transactions)` — a pure function returning `{ Food, Transport, Fun }` totals
- Chart instance is created once on load; `chart.data` and `chart.update()` are called on re-renders
- Empty state: when `transactions.length === 0`, the chart is hidden and a placeholder message is shown

### 6. Storage Module

Wraps `localStorage` with a simple key-based API.

```javascript
const STORAGE_KEY = 'expense_transactions';

function saveToStorage(transactions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}
```

---

## Data Models

### Transaction

```javascript
{
  id: string,        // UUID or timestamp-based unique ID, e.g. crypto.randomUUID()
  name: string,      // item name, trimmed, non-empty
  amount: number,    // positive float, e.g. 12.50
  category: string   // 'Food' | 'Transport' | 'Fun'
}
```

### In-Memory State

```javascript
let transactions = [];  // Array<Transaction>
```

This is the single source of truth. All UI renders derive from this array.

### Storage Format

The `transactions` array is serialized as a JSON string and stored under the key `"expense_transactions"` in `localStorage`. On load, it is deserialized back to an array. If the key does not exist or is unparseable, the app defaults to an empty array.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validation rejects blank or whitespace-only names

*For any* string composed entirely of whitespace characters (including the empty string), `validate({ name, amount, category })` SHALL return `valid: false` and include a `name` error.

**Validates: Requirements 1.3**

---

### Property 2: Validation rejects non-positive amounts

*For any* numeric value that is zero or negative (including NaN and non-numeric strings), `validate({ name, amount, category })` SHALL return `valid: false` and include an `amount` error.

**Validates: Requirements 1.3**

---

### Property 3: Adding a transaction grows the list by one

*For any* valid transaction input and any existing transaction list of length N, after calling `addTransaction`, the resulting list SHALL have length N + 1 and the new transaction SHALL be present in the list.

**Validates: Requirements 1.4**

---

### Property 4: Balance equals sum of all amounts

*For any* array of transactions, `calculateTotal(transactions)` SHALL equal the arithmetic sum of all `amount` fields. This must hold for all list sizes — empty, single, and multiple transactions.

**Validates: Requirements 3.9**

---

### Property 5: Category aggregation covers all amounts

*For any* array of transactions, the sum of all values in `aggregateByCategory(transactions)` SHALL equal `calculateTotal(transactions)`. No amount is dropped or double-counted.

**Validates: Requirements 4.11**

---

### Property 6: Storage round-trip preserves transactions

*For any* array of transactions, calling `saveToStorage(transactions)` followed by `loadFromStorage()` SHALL return an array that is deeply equal to the original — same length, same order, same field values for each transaction.

**Validates: Requirements 5.14, 5.15**

---

### Property 7: Deleting a transaction removes exactly that transaction

*For any* transaction list and any transaction ID present in that list, after deleting by that ID the resulting list SHALL have length N − 1, SHALL NOT contain the deleted ID, and all other transactions SHALL remain unchanged.

**Validates: Requirements 2.8**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Form submitted with empty name | Inline error shown next to name field; form not submitted |
| Form submitted with zero/negative amount | Inline error shown next to amount field; form not submitted |
| Form submitted with no category selected | Inline error shown next to category field; form not submitted |
| localStorage quota exceeded on write | Log warning to console; show transient toast or alert to user |
| localStorage data is corrupt (invalid JSON) | Catch `JSON.parse` error; default to empty array; do not crash |
| Chart.js CDN fails to load | Chart container shows a fallback text message; rest of app functions normally |
| Transaction ID not found on delete | No-op; log warning to console |

All errors that could arise from `localStorage` operations are wrapped in try/catch to prevent uncaught exceptions from crashing the app.

---

## Testing Strategy

### Dual Testing Approach

This app uses **unit tests** for pure logic functions and **property-based tests** for the core business logic invariants. UI-level behavior (form rendering, scroll, Chart.js rendering) is covered by example-based tests.

Property-based tests use **[fast-check](https://github.com/dubzzz/fast-check)** (loaded via CDN or npm for test execution). Each property-based test runs a minimum of **100 iterations**.

### Unit Tests

Focused on specific examples and edge cases:

- `validate` — empty name, whitespace name, negative amount, zero amount, invalid category, all-valid input
- `calculateTotal` — empty array returns 0, single transaction, multiple transactions with decimals
- `aggregateByCategory` — all same category, mixed categories, empty list
- `loadFromStorage` — missing key returns `[]`, corrupt JSON returns `[]`, valid JSON returns parsed array
- Transaction delete — removes correct entry, no-op on unknown ID

### Property-Based Tests

Each test references the design property it validates. Tag format: `Feature: expense-budget-visualizer, Property {N}: {title}`

| Test | Property | Library Arbitraries |
|---|---|---|
| Validation rejects blank/whitespace names | Property 1 | `fc.string()` filtered to whitespace-only |
| Validation rejects non-positive amounts | Property 2 | `fc.oneof(fc.float({ max: 0 }), fc.constant(NaN))` |
| Add transaction grows list by 1 | Property 3 | `fc.array(validTransaction())`, `fc.record(validFields)` |
| Balance equals sum of amounts | Property 4 | `fc.array(fc.float({ min: 0.01, max: 10000 }))` |
| Category aggregation sums to total | Property 5 | `fc.array(validTransaction())` |
| Storage round-trip preserves data | Property 6 | `fc.array(validTransaction())` |
| Delete removes exactly one transaction | Property 7 | `fc.array(validTransaction(), { minLength: 1 })` |

### Integration / Smoke Tests

- App loads with no localStorage data → empty list, $0.00 balance, empty state chart message shown
- App loads with pre-seeded localStorage data → list, balance, and chart all render correctly
- Chart.js CDN loads and chart renders on page load

### Performance

- Measure time from page load to first render; target < 2 seconds
- Measure time from form submit to UI update; target < 100ms
- These are verified manually or via browser DevTools Performance panel
