# Design Document: Expense & Budget Visualizer

## Overview

A fully client-side single-page web application that lets users log, view, and delete expense transactions. The app maintains a running total balance and a live pie chart of spending by category. All state is persisted in the browser's Local Storage — no server, no build step, no dependencies beyond a CDN-loaded Chart.js.

The implementation is intentionally minimal: one HTML file, one CSS file (`css/style.css`), and one JavaScript file (`js/app.js`). Chart.js is loaded via a `<script>` CDN tag.

---

## Architecture

The app follows a simple **data → render** cycle:

```
User Action
    │
    ▼
Mutate in-memory array (transactions[])
    │
    ▼
Persist to Local Storage (saveTransactions)
    │
    ▼
Re-render UI (renderAll)
    ├── renderTransactionList()
    ├── renderBalance()
    └── renderChart()
```

There is no framework or reactive system. Every mutation calls `renderAll()`, which rebuilds the DOM list, recalculates the balance, and updates the Chart.js instance. This keeps the data flow predictable and easy to trace.

### Key Design Decisions

- **Single source of truth**: The `transactions` array in memory is always the authoritative state. Local Storage is a serialized mirror; the DOM is a rendered view.
- **No module bundler**: All logic lives in one IIFE-wrapped JS file to avoid global namespace pollution while staying build-tool-free.
- **Chart.js over canvas-from-scratch**: Chart.js via CDN satisfies Requirement 5.4 and provides accessible, animated charts with minimal code.
- **UUID via `crypto.randomUUID()`**: Supported in all target browsers (Chrome, Firefox, Edge, Safari stable). Used to give each transaction a stable identity for deletion.

---

## Components and Interfaces

### HTML Structure (`index.html`)

```
<body>
  <header>          — App title
  <main>
    <section#form-section>
      <form#transaction-form>
        <input#item-name>
        <input#amount>
        <select#category>   (Food | Transport | Fun)
        <button[type=submit]>
        <div#form-errors>   — inline validation messages
    <section#summary-section>
      <div#balance-display> — shows total
      <canvas#spending-chart>
    <section#list-section>
      <ul#transaction-list> — scrollable list of transactions
```

### JavaScript Functions (`js/app.js`)

All functions are defined inside an IIFE `(function() { ... })()`.

| Function | Responsibility |
|---|---|
| `loadTransactions()` | Read & parse JSON from Local Storage; populate `transactions[]` |
| `saveTransactions()` | Serialize `transactions[]` to JSON and write to Local Storage |
| `addTransaction(name, amount, category)` | Push new transaction object, save, re-render |
| `deleteTransaction(id)` | Filter out by id, save, re-render |
| `computeBalance()` | Sum all `transaction.amount` values |
| `computeCategoryTotals()` | Reduce transactions into `{ Food, Transport, Fun }` totals |
| `renderTransactionList()` | Rebuild `#transaction-list` DOM from `transactions[]` |
| `renderBalance()` | Update `#balance-display` text |
| `renderChart()` | Update or initialize Chart.js pie chart |
| `renderAll()` | Call renderTransactionList + renderBalance + renderChart |
| `validateForm(name, amount)` | Return array of error strings; empty = valid |
| `handleFormSubmit(event)` | Parse form, validate, call addTransaction or show errors |
| `init()` | Load from storage, attach event listeners, renderAll |

### CSS (`css/style.css`)

Single file, no preprocessor. Organized in sections:

1. Reset / base typography
2. Layout (CSS Grid for main two-column layout on wider screens, single column on mobile)
3. Form styles and validation error states
4. Transaction list item styles (including delete button)
5. Balance display
6. Chart container sizing

---

## Data Models

### Transaction Object

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Coffee",
  "amount": 4.50,
  "category": "Food"
}
```

| Field | Type | Constraints |
|---|---|---|
| `id` | string (UUID v4) | Generated via `crypto.randomUUID()`, immutable after creation |
| `name` | string | Non-empty after trim |
| `amount` | number | Positive float, parsed from form input |
| `category` | string enum | One of `"Food"`, `"Transport"`, `"Fun"` |

### Local Storage Schema

- **Key**: `"expense-visualizer-transactions"`
- **Value**: JSON-serialized array of Transaction objects

```js
// Write
localStorage.setItem("expense-visualizer-transactions", JSON.stringify(transactions));

// Read
const raw = localStorage.getItem("expense-visualizer-transactions");
const transactions = raw ? JSON.parse(raw) : [];
```

On parse failure (corrupted data), the app falls back to an empty array and overwrites the corrupted entry.

### Category Totals (derived, not stored)

```js
// Computed on demand from transactions[]
{
  Food: 12.50,
  Transport: 0,
  Fun: 34.00
}
```

Only categories with `total > 0` are passed to Chart.js to avoid zero-slice rendering.

---

## Chart.js Integration

Chart.js 4.x is loaded via CDN:

```html
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
```

A single `Chart` instance is created on `init()` and stored in a module-level variable `let chartInstance = null`. On every `renderChart()` call:

1. Compute category totals from `transactions[]`
2. Filter to categories with `total > 0`
3. If `chartInstance` exists, update `chartInstance.data.labels`, `chartInstance.data.datasets[0].data`, then call `chartInstance.update()`
4. If `chartInstance` is null (first render), create a new `Chart(canvas, config)` and assign to `chartInstance`

This avoids destroying and recreating the canvas element on every update, which preserves Chart.js animations and prevents memory leaks.

**Chart config:**
```js
{
  type: 'pie',
  data: {
    labels: ['Food', 'Transport', 'Fun'],   // filtered to non-zero
    datasets: [{
      data: [12.50, 0, 34.00],              // filtered to non-zero
      backgroundColor: ['#f97316', '#3b82f6', '#a855f7']
    }]
  },
  options: {
    responsive: true,
    plugins: { legend: { position: 'bottom' } }
  }
}
```

---

## Requirements Traceability

| Requirement | Implementation |
|---|---|
| 1.1 — Form fields | `<input#item-name>`, `<input#amount>`, `<select#category>` in `index.html` |
| 1.2 — Submit adds transaction | `handleFormSubmit` → `addTransaction` → `saveTransactions` + `renderAll` |
| 1.3 — Form resets after add | `form.reset()` called inside `handleFormSubmit` on success |
| 1.4 — Validation errors | `validateForm()` returns errors; `#form-errors` div shows inline messages |
| 2.1 — List shows name/amount/category | `renderTransactionList()` builds `<li>` with all three fields |
| 2.2 — Restore on page load | `init()` calls `loadTransactions()` then `renderAll()` |
| 2.3 — Scrollable list | CSS `overflow-y: auto` + `max-height` on `#transaction-list` |
| 3.1 — Delete control per item | Each `<li>` includes a `<button data-id="...">Delete</button>` |
| 3.2 — Delete removes from list and storage | Click handler → `deleteTransaction(id)` → `saveTransactions` + `renderAll` |
| 4.1 — Balance shows sum | `renderBalance()` calls `computeBalance()` |
| 4.2/4.3 — Balance updates on add/delete | `renderAll()` called after every mutation |
| 4.4 — Zero balance when empty | `computeBalance()` returns 0 for empty array |
| 5.1 — Pie chart by category | `renderChart()` uses `computeCategoryTotals()`, filters zero-value categories |
| 5.2/5.3 — Chart updates on add/delete | `renderAll()` → `renderChart()` after every mutation |
| 5.4 — CDN chart library | Chart.js loaded via `<script src="https://cdn.jsdelivr.net/npm/chart.js">` |
| 6.1/6.2 — Persist on add/delete | `saveTransactions()` called inside `addTransaction` and `deleteTransaction` |
| 6.3 — Restore on load | `loadTransactions()` in `init()` reads from Local Storage |
| 7.1 — HTML/CSS/JS only | No framework, no backend, no build step |
| 7.2 — One CSS file in css/ | `css/style.css` only |
| 7.3 — One JS file in js/ | `js/app.js` only |
| 7.4 — Cross-browser | Uses only baseline Web APIs: DOM, Local Storage, `crypto.randomUUID()`, Chart.js |

---

## File / Folder Structure

```
/
├── index.html
├── css/
│   └── style.css
└── js/
    └── app.js
```

Chart.js is CDN-only; no `node_modules`, no `package.json`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Add transaction round-trip

*For any* valid transaction (non-empty name, positive amount, valid category), calling `addTransaction` should result in the transaction appearing in both the in-memory `transactions` array and in Local Storage.

**Validates: Requirements 1.2, 6.1**

---

### Property 2: Form resets after successful add

*For any* valid transaction submission, after `addTransaction` completes the form's input fields should all be empty/default.

**Validates: Requirements 1.3**

---

### Property 3: Validation rejects any combination of missing fields

*For any* form submission where one or more of name, amount, or category is empty or invalid, `validateForm` should return a non-empty array of error strings, and no transaction should be added to the list.

**Validates: Requirements 1.4**

---

### Property 4: Transaction list renders all required fields and delete control

*For any* array of transactions, `renderTransactionList` should produce a DOM list where every item contains the transaction's name, amount, category, and a delete button with the transaction's id.

**Validates: Requirements 2.1, 3.1**

---

### Property 5: Storage persistence round-trip on load

*For any* array of transactions written to Local Storage, calling `loadTransactions` should return an array that is deeply equal to the original (same ids, names, amounts, categories, same order).

**Validates: Requirements 2.2, 6.3**

---

### Property 6: Delete removes transaction from list and storage

*For any* transaction present in the `transactions` array, calling `deleteTransaction(id)` should result in that transaction no longer appearing in the array or in Local Storage, while all other transactions remain unchanged.

**Validates: Requirements 3.2, 6.2**

---

### Property 7: Balance equals sum of all transaction amounts

*For any* array of transactions (including the empty array, which is an edge case returning 0), `computeBalance` should return a value equal to the arithmetic sum of all `amount` fields.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

---

### Property 8: Category totals are correct and zero-value categories are excluded

*For any* array of transactions, `computeCategoryTotals` should return an object where each category's value equals the sum of amounts for transactions in that category, and categories with a total of 0 should not appear in the filtered output passed to the chart.

**Validates: Requirements 5.1, 5.2, 5.3**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Local Storage parse failure (corrupted JSON) | `try/catch` around `JSON.parse`; fall back to `[]` and overwrite the corrupted key |
| Local Storage quota exceeded | `try/catch` around `localStorage.setItem`; show a non-blocking console warning (silent fail — data still in memory for the session) |
| `crypto.randomUUID()` unavailable | Fallback: `Date.now().toString(36) + Math.random().toString(36).slice(2)` |
| Amount field is non-numeric or zero/negative | `validateForm` catches this and returns an error string; transaction is not created |
| Chart.js CDN fails to load | `window.onerror` or `<script onerror>` hides the chart canvas and shows a static text fallback |
| Empty transaction list | `computeBalance` returns 0; `renderChart` skips chart creation (no data to display) |

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, integration points, and error conditions
- **Property tests** verify universal correctness across randomized inputs

### Property-Based Testing

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript, no build step needed with a CDN or simple `npm install` for test environment)

Each property test runs a **minimum of 100 iterations** with randomly generated inputs.

Each test is tagged with a comment in the format:
`// Feature: local-storage-web-app, Property N: <property_text>`

| Property | Test Description |
|---|---|
| P1 | Generate random valid (name, amount, category) triples → call `addTransaction` → assert transaction in array and in `localStorage` |
| P2 | Generate random valid transactions → submit form → assert all form fields are empty strings |
| P3 | Generate random subsets of missing/invalid fields → call `validateForm` → assert errors array is non-empty and no transaction added |
| P4 | Generate random transaction arrays → call `renderTransactionList` → assert each `<li>` contains name, amount, category text and a `[data-id]` delete button |
| P5 | Generate random transaction arrays → serialize to `localStorage` → call `loadTransactions` → assert deep equality |
| P6 | Generate random transaction arrays with at least one entry → pick random id → call `deleteTransaction` → assert id absent from array and storage, others unchanged |
| P7 | Generate random transaction arrays (including empty) → call `computeBalance` → assert equals `array.reduce((s, t) => s + t.amount, 0)` |
| P8 | Generate random transaction arrays → call `computeCategoryTotals` → assert each category sum is correct and zero-total categories are absent from filtered output |

### Unit Tests

Unit tests focus on:

- **Specific examples**: Adding a single known transaction and verifying the exact rendered output
- **Edge cases**: Empty transaction list renders empty `<ul>`, balance shows `0`, chart receives no data
- **Error conditions**: Corrupted Local Storage JSON falls back to empty array; CDN failure shows fallback message
- **Integration**: `init()` correctly wires `loadTransactions` → `renderAll` on page load

### Test File Structure (suggested)

```
tests/
├── unit/
│   ├── storage.test.js
│   ├── balance.test.js
│   ├── validation.test.js
│   └── render.test.js
└── property/
    ├── addTransaction.property.test.js
    ├── deleteTransaction.property.test.js
    ├── balance.property.test.js
    ├── categoryTotals.property.test.js
    └── persistence.property.test.js
```
