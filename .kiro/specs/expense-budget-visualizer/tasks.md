# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a single-page, client-side expense tracker using plain HTML, CSS, and Vanilla JavaScript following a unidirectional data flow pattern: **User Action → State Mutation → Persist to Storage → Re-render UI**. All logic resides in `js/app.js`, styles in `css/styles.css`, and the entry point is `index.html`. Chart.js is loaded via CDN. Data is persisted in `localStorage`. Tests use [Vitest](https://vitest.dev/) with [fast-check](https://fast-check.dev/) for property-based testing.

---

## Tasks

- [ ] 1. Set up project structure and testing framework
  - Create `index.html`, `css/styles.css`, and `js/app.js` files with skeleton content
  - Add `package.json` with Vitest and fast-check as dev dependencies
  - Add `vitest.config.js` (or equivalent config) pointing to the test directory
  - Create `js/app.test.js` as the single test file for all unit and property-based tests
  - _Requirements: 6.16, 6.17_

- [x] 2. Implement the Validator module and its tests
  - [x] 2.1 Implement `validate(formData)` pure function in `js/app.js`
    - Accept `{ name, amount, category }` as input
    - Return `{ valid: true }` when all fields pass, or `{ valid: false, errors: { name?, amount?, category? } }` on failure
    - Rules: `name` must be non-empty after trimming; `amount` must be a finite number > 0; `category` must be one of `['Food', 'Transport', 'Fun']`
    - _Requirements: 1.2, 1.3_

  - [ ]* 2.2 Write property test for Validator — Property 1: Validation rejects blank or whitespace-only names
    - **Property 1: Validation rejects blank or whitespace-only names**
    - Use `fc.string()` filtered to whitespace-only strings (including empty string)
    - Assert `validate({ name, amount: 1, category: 'Food' }).valid === false` and `errors.name` is defined
    - **Validates: Requirements 1.3**

  - [ ]* 2.3 Write property test for Validator — Property 2: Validation rejects non-positive amounts
    - **Property 2: Validation rejects non-positive amounts**
    - Use `fc.oneof(fc.double({ max: 0, noNaN: false }), fc.constant(NaN))` for invalid amounts
    - Assert `validate({ name: 'item', amount, category: 'Food' }).valid === false` and `errors.amount` is defined
    - **Validates: Requirements 1.3**

  - [ ]* 2.4 Write unit tests for `validate`
    - Test: empty name → error; whitespace-only name → error; negative amount → error; zero amount → error; invalid category → error; all valid → `{ valid: true }`
    - _Requirements: 1.2, 1.3_

- [x] 3. Implement the Storage module and its tests
  - [x] 3.1 Implement `saveToStorage(transactions)` and `loadFromStorage()` in `js/app.js`
    - `saveToStorage`: serialize array to JSON and write to `localStorage` under key `"expense_transactions"`; wrap in try/catch and log warnings on quota errors
    - `loadFromStorage`: read from `localStorage`, parse JSON, return empty array if key is missing or JSON is invalid (catch `JSON.parse` errors)
    - _Requirements: 5.14, 5.15, 6.18_

  - [ ]* 3.2 Write property test for Storage — Property 6: Storage round-trip preserves transactions
    - **Property 6: Storage round-trip preserves transactions**
    - Use `fc.array(validTransactionArbitrary())` to generate arbitrary transaction arrays
    - Call `saveToStorage(txns)` then `loadFromStorage()` and assert deep equality (same length, order, and field values)
    - **Validates: Requirements 5.14, 5.15**

  - [ ]* 3.3 Write unit tests for Storage
    - Test: missing key returns `[]`; corrupt JSON returns `[]`; valid JSON returns parsed array
    - _Requirements: 5.14, 5.15_

- [x] 4. Implement core state functions and their tests
  - [x] 4.1 Implement `addTransaction(data)` state mutation function in `js/app.js`
    - Generate a unique `id` via `crypto.randomUUID()`
    - Push the new transaction object `{ id, name, amount, category }` into the in-memory `transactions` array
    - Call `saveToStorage` then trigger a full UI re-render
    - _Requirements: 1.4_

  - [ ]* 4.2 Write property test for state — Property 3: Adding a transaction grows the list by one
    - **Property 3: Adding a transaction grows the list by one**
    - Use `fc.array(validTransactionArbitrary())` for existing state and `fc.record(validFields)` for new input
    - Assert that after `addTransaction`, the array length is N + 1 and the new transaction is present
    - **Validates: Requirements 1.4**

  - [x] 4.3 Implement `deleteTransaction(id)` state mutation function in `js/app.js`
    - Filter the `transactions` array to remove the entry matching `id`; no-op and log warning if ID not found
    - Call `saveToStorage` then trigger a full UI re-render
    - _Requirements: 2.8_

  - [ ]* 4.4 Write property test for state — Property 7: Deleting a transaction removes exactly that transaction
    - **Property 7: Deleting a transaction removes exactly that transaction**
    - Use `fc.array(validTransactionArbitrary(), { minLength: 1 })` and pick a random ID from the array
    - Assert list length is N − 1, the deleted ID is absent, and all remaining transactions are unchanged
    - **Validates: Requirements 2.8**

  - [ ]* 4.5 Write unit tests for `addTransaction` and `deleteTransaction`
    - Test: delete removes the correct entry; delete is a no-op on unknown ID; add populates correct fields
    - _Requirements: 1.4, 2.8_

- [ ] 5. Checkpoint — Ensure all tests pass
  - Run `npx vitest --run` and confirm all unit and property-based tests pass. Ask the user if any questions arise before continuing.

- [x] 6. Implement pure computation functions and their tests
  - [x] 6.1 Implement `calculateTotal(transactions)` pure function in `js/app.js`
    - Sum all `amount` fields using `Array.prototype.reduce`; return `0` for an empty array
    - _Requirements: 3.9_

  - [ ]* 6.2 Write property test for totals — Property 4: Balance equals sum of all amounts
    - **Property 4: Balance equals sum of all amounts**
    - Use `fc.array(fc.float({ min: 0.01, max: 10000, noNaN: true }))` to generate amount arrays
    - Wrap amounts into transaction-shaped objects and assert `calculateTotal(txns)` equals the arithmetic sum
    - **Validates: Requirements 3.9**

  - [x] 6.3 Implement `aggregateByCategory(transactions)` pure function in `js/app.js`
    - Return an object `{ Food: number, Transport: number, Fun: number }` with summed amounts per category; default each to `0`
    - _Requirements: 4.11_

  - [ ]* 6.4 Write property test for aggregation — Property 5: Category aggregation covers all amounts
    - **Property 5: Category aggregation covers all amounts**
    - Use `fc.array(validTransactionArbitrary())` to generate mixed-category arrays
    - Assert `Food + Transport + Fun` totals from `aggregateByCategory` equal `calculateTotal`
    - **Validates: Requirements 4.11**

  - [ ]* 6.5 Write unit tests for `calculateTotal` and `aggregateByCategory`
    - Test: empty array → 0; single transaction; multiple transactions with decimals; all same category; mixed categories
    - _Requirements: 3.9, 4.11_

- [x] 7. Build the HTML skeleton and CSS styles
  - [x] 7.1 Build `index.html` DOM structure
    - Add `<form>` with `#item-name`, `#amount`, `#category` fields, error message spans, and submit button
    - Add `<div id="balance-display">` for total balance
    - Add `<div id="transaction-list">` scrollable container with empty-state message
    - Add `<canvas id="expense-chart">` and a chart empty-state `<p>` element
    - Load Chart.js via CDN `<script>` tag; load `js/app.js` as a module or deferred script
    - _Requirements: 1.1, 2.6, 2.7, 3.9, 4.11, 4.13, 6.16, 6.20_

  - [x] 7.2 Write `css/styles.css` layout and visual styles
    - Implement clean visual hierarchy: header balance strip, two-column or stacked layout for form and list, chart section below
    - Add scrollable constraint on `#transaction-list` (`max-height` + `overflow-y: scroll`)
    - Ensure sufficient color contrast (WCAG AA) and clear spacing between sections
    - Style inline error messages (red, small font, positioned near relevant field)
    - Style the delete button on each transaction row
    - _Requirements: 2.7, 6.19, 7.23_

- [x] 8. Implement UI render functions in `js/app.js`
  - [x] 8.1 Implement `renderTransactionList()` function
    - Clear and rebuild `#transaction-list` from the `transactions` array
    - Each row shows `name`, `amount` (formatted as currency via `Intl.NumberFormat`), `category`, and a delete button with `data-id` attribute
    - Show empty-state message when `transactions.length === 0`
    - Attach click handler on the delete button to call `deleteTransaction(id)`
    - _Requirements: 2.6, 2.7, 2.8_

  - [x] 8.2 Implement `renderBalanceDisplay()` function
    - Read `calculateTotal(transactions)` and update the text content of `#balance-display`
    - Format using `Intl.NumberFormat` for currency display (e.g., `$125.50`)
    - _Requirements: 3.9, 3.10_

  - [x] 8.3 Implement `renderChart()` function using Chart.js
    - On first call, instantiate a `new Chart(canvas, config)` pie chart and store the instance
    - On subsequent calls, update `chart.data.datasets[0].data` and `chart.data.labels`, then call `chart.update()`
    - Hide the `<canvas>` and show the empty-state message when `transactions.length === 0`; reverse when transactions exist
    - Use `aggregateByCategory(transactions)` to derive chart data
    - _Requirements: 4.11, 4.12, 4.13, 6.20_

  - [x] 8.4 Implement `renderAll()` orchestrator function
    - Call `renderTransactionList()`, `renderBalanceDisplay()`, and `renderChart()` in sequence
    - This is the single re-render entry point called after every state mutation
    - _Requirements: 3.10, 4.12_

- [x] 9. Wire the Input Form to state and render pipeline
  - [x] 9.1 Attach form submit event listener
    - On submit: call `event.preventDefault()`
    - Read field values, call `validate(formData)`
    - On invalid: display per-field inline errors; do not reset form
    - On valid: clear any existing errors, call `addTransaction(data)`, reset form fields
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 10. Implement app initialization and localStorage boot sequence
  - [x] 10.1 Implement `init()` function that runs on `DOMContentLoaded`
    - Call `loadFromStorage()` and assign result to the in-memory `transactions` array
    - Call `renderAll()` to paint initial UI from persisted data
    - Attach the form submit listener and any global event delegates
    - _Requirements: 5.14, 6.19_

- [ ] 11. Final Checkpoint — Ensure all tests pass and app runs correctly
  - Run `npx vitest --run` and confirm all tests pass.
  - Open `index.html` in a browser, verify: empty state loads, add/delete transactions updates list + balance + chart, data persists across page reload.
  - Ask the user if any questions arise before marking complete.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP. The core app functions without them.
- Each task references the specific requirement clauses it satisfies for full traceability.
- The `validTransactionArbitrary()` helper (used across multiple property tests) should be defined once at the top of `js/app.test.js` and reused.
- Checkpoints at tasks 5 and 11 ensure incremental validation before integration.
- Property-based tests run a minimum of 100 iterations each using fast-check defaults.
- All `localStorage` writes in `saveToStorage` must be wrapped in try/catch to handle quota-exceeded errors gracefully (log + alert user).

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "2.4", "3.2", "3.3", "4.3"] },
    { "id": 3, "tasks": ["4.2", "4.4", "4.5", "6.1", "6.3", "7.1", "7.2"] },
    { "id": 4, "tasks": ["6.2", "6.4", "6.5", "8.1", "8.2", "8.3"] },
    { "id": 5, "tasks": ["8.4", "9.1"] },
    { "id": 6, "tasks": ["10.1"] }
  ]
}
```
