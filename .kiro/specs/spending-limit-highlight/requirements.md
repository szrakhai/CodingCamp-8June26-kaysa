# Requirements Document

## Introduction

This feature adds visual highlighting to transaction rows in the Expense & Budget Visualizer when a transaction's amount exceeds a defined spending limit of $100. The highlight renders automatically whenever the transaction list is built or rebuilt — on initial load, on add, and on delete — following the app's existing unidirectional data flow (state mutation → persist → re-render). No existing transaction functionality is changed.

## Glossary

- **App**: The Expense & Budget Visualizer web application (consistent with the existing glossary).
- **Transaction_List**: The UI component rendered inside `#transaction-list` that displays all recorded transactions.
- **Transaction_Item**: A single `.transaction-item` row in the Transaction_List, representing one recorded transaction.
- **Spending_Limit**: The fixed monetary threshold above which a transaction amount is considered over-limit. Defined as the constant `SPENDING_LIMIT = 100` in `js/app.js`. Set to **$100.00**.
- **Over-Limit_Highlight**: A distinct visual treatment (background color and/or border) applied to a Transaction_Item whose amount exceeds the Spending_Limit.
- **Renderer**: The `renderTransactionList()` function in `js/app.js` that builds Transaction_Item DOM elements from the in-memory `transactions` array.

---

## Requirements

### Requirement 1: Define the Spending Limit Constant

**User Story:** As a developer maintaining the app, I want a single, clearly-named constant for the spending limit, so that the threshold can be updated in one place without hunting through the codebase.

#### Acceptance Criteria

1. THE App SHALL define a named constant `SPENDING_LIMIT` in `js/app.js` with a numeric value of `100`.
2. THE Renderer SHALL read the over-limit threshold exclusively from `SPENDING_LIMIT` using a strict greater-than (`>`) comparison against each transaction's `amount` field.
3. WHEN the `SPENDING_LIMIT` constant is changed to a different numeric value, THE Renderer SHALL apply the `over-limit` class based on the new threshold without any other code changes.

---

### Requirement 2: Apply Over-Limit Highlight to Transaction Items

**User Story:** As a user reviewing my transactions, I want transactions over $100 to stand out visually, so that I can immediately identify high-value expenses without reading every amount.

#### Acceptance Criteria

1. WHEN the Renderer builds a Transaction_Item and the transaction's `amount` is strictly greater than `SPENDING_LIMIT`, THE App SHALL add the CSS class `over-limit` to that Transaction_Item's root element.
2. WHEN the Renderer builds a Transaction_Item and the transaction's `amount` is less than or equal to `SPENDING_LIMIT` (including exactly $100.00), THE App SHALL NOT add the `over-limit` class to that Transaction_Item's root element.
3. THE `over-limit` CSS class SHALL apply a `background-color` value that differs from the default `.transaction-item` background color as defined by the `--color-surface` design token.
4. THE `over-limit` CSS class SHALL maintain a contrast ratio of at least 3:1 between the highlight `background-color` and the `--color-surface` token value, in both light and dark modes.

---

### Requirement 3: Highlight Stays in Sync with State Changes

**User Story:** As a user managing transactions, I want the highlight to appear or disappear automatically as I add or remove transactions, so that the visual state always matches the actual data.

#### Acceptance Criteria

1. WHEN a transaction is added or deleted, THE Renderer SHALL re-evaluate the `over-limit` class for every Transaction_Item in the fully rebuilt list during the same render cycle.
2. WHEN a transaction with an `amount` greater than `SPENDING_LIMIT` is deleted, THE Renderer SHALL render the remaining list with the `over-limit` class absent from every Transaction_Item whose amount is ≤ `SPENDING_LIMIT`.
3. WHEN a new transaction is added with an `amount` greater than `SPENDING_LIMIT`, THE Renderer SHALL apply the `over-limit` class to the corresponding Transaction_Item in the same render cycle triggered by the add operation.
4. WHEN the App is loaded and transactions are restored from Storage, THE Renderer SHALL evaluate and apply the `over-limit` class to all qualifying Transaction_Items during the initial render.

---

### Requirement 4: Preserve Existing Transaction Functionality

**User Story:** As a user of the existing app, I want the highlight feature to be additive only, so that adding this feature does not break any current behavior.

#### Acceptance Criteria

1. THE Renderer SHALL preserve the existing `role="listitem"` attribute, `data-id` attribute, and all child elements (name, amount, category, delete button) on every Transaction_Item regardless of whether the `over-limit` class is applied.
2. IF the `over-limit` class is present on a Transaction_Item, THEN THE delete button on that Transaction_Item SHALL remain fully functional and SHALL invoke `deleteTransaction()` with the transaction ID that matches the `data-id` attribute on that Transaction_Item.
3. IF the `over-limit` class is present on a Transaction_Item, THEN hovering over that Transaction_Item SHALL produce a `background-color` value different from the resting `over-limit` background, consistent with the existing hover transition behavior.
4. WHILE dark mode is active (`body.dark`), THE `over-limit` background-color SHALL differ from the `--color-surface` value in dark mode so that over-limit rows remain visually distinct from standard rows.
