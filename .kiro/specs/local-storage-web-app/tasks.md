# Implementation Tasks: Expense & Budget Visualizer

## Tasks

- [x] 1. Project Scaffolding
  - Create `index.html` with full HTML structure: `<header>`, `<main>` containing `#form-section`, `#summary-section`, and `#list-section`
  - Add `<form id="transaction-form">` with `<input id="item-name">`, `<input id="amount">`, `<select id="category">` (options: Food, Transport, Fun), submit button, and `<div id="form-errors">`
  - Add `<div id="balance-display">` and `<canvas id="spending-chart">` inside `#summary-section`
  - Add `<ul id="transaction-list">` inside `#list-section`
  - Load Chart.js via CDN: `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>`
  - Link `css/style.css` and `js/app.js`
  - Create empty `css/style.css` and `js/app.js` files
  - _Requires: R7.1, R7.2, R7.3, R1.1, R5.4_

- [x] 2. CSS Styling
  - Add reset and base typography styles
  - Implement CSS Grid layout: two-column on wider screens, single column on mobile (responsive)
  - Style the form, inputs, select, and submit button
  - Add validation error styles for `#form-errors`
  - Style `#transaction-list` with `overflow-y: auto` and `max-height` for scrollability
  - Style individual list items including the delete button
  - Style `#balance-display` with clear visual hierarchy
  - Size the chart container appropriately
  - Include responsive design for mobile devices
  - _Requires: R2.3, NFR-2, NFR-3_

- [x] 3. Core Data Functions
  - Implement `loadTransactions()`: read and JSON-parse from `localStorage.getItem("expense-visualizer-transactions")`; return `[]` on missing or parse error
  - Implement `saveTransactions()`: JSON-stringify the `transactions` array and write to `localStorage.setItem`
  - Implement `addTransaction(name, amount, category)`: create `{ id, name, amount, category }` object using `crypto.randomUUID()`, push to `transactions`, call `saveTransactions()` and `renderAll()`
  - Implement `deleteTransaction(id)`: filter `transactions` by id, call `saveTransactions()` and `renderAll()`
  - Implement `computeBalance()`: return sum of all `transaction.amount` values (0 for empty array)
  - Implement `computeCategoryTotals()`: reduce transactions into `{ Food, Transport, Fun }` totals; return only entries with `total > 0`
  - _Requires: R1.2, R3.2, R4.1, R4.4, R5.1, R6.1, R6.2, R6.3_

- [x] 4. Render Functions
  - Implement `renderTransactionList()`: clear and rebuild `#transaction-list` DOM; each `<li>` shows name, amount, category, and a `<button data-id="...">Delete</button>`
  - Implement `renderBalance()`: update `#balance-display` text with result of `computeBalance()`
  - Implement `renderChart()`: compute category totals; if `chartInstance` exists update its data and call `.update()`; otherwise create new `Chart` instance with pie type, filtered labels/data, and colors `#f97316` (Food), `#3b82f6` (Transport), `#a855f7` (Fun)
  - Implement `renderAll()`: call `renderTransactionList()`, `renderBalance()`, `renderChart()` in sequence
  - _Requires: R2.1, R3.1, R4.1, R4.2, R4.3, R4.4, R5.1, R5.2, R5.3_

- [x] 5. Form Validation and Submission
  - Implement `validateForm(name, amount)`: return array of error strings for empty name, empty/non-positive amount; return empty array if valid
  - Implement `handleFormSubmit(event)`: prevent default, read form values, call `validateForm`; if errors display them in `#form-errors`; if valid call `addTransaction` and reset the form
  - _Requires: R1.1, R1.2, R1.3, R1.4_

- [x] 6. Init and Event Wiring
  - Implement `init()`: call `loadTransactions()`, attach `submit` listener on `#transaction-form` pointing to `handleFormSubmit`, attach delegated `click` listener on `#transaction-list` for delete buttons calling `deleteTransaction(id)`, call `renderAll()`
  - Wrap all code in an IIFE and call `init()` on `DOMContentLoaded`
  - _Requires: R2.2, R6.3_

- [x] 7. End-to-End Verification
  - Open `index.html` directly in Chrome, Firefox, Edge, and Safari
  - Add several transactions across all three categories and verify list, balance, and chart update correctly
  - Refresh the page and verify all data is restored from Local Storage
  - Delete a transaction and verify list, balance, and chart update correctly
  - Submit the form with missing fields and verify inline error messages appear
  - _Requires: R7.4, all requirements_
