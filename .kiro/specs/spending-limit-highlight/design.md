# Design Document: Spending Limit Highlight

## Overview

The Spending Limit Highlight feature adds a user-configurable spending cap to the Expense & Budget Visualizer. When the sum of all transactions meets or exceeds the cap, the balance display turns red and an inline warning banner appears. The limit persists in `localStorage` across page refreshes.

All changes are confined to the three existing files: `index.html`, `css/style.css`, and `js/app.js`. No new files are created.

---

## Architecture

The feature follows the existing pattern of the app: a single IIFE in `js/app.js` owns all state and logic; the HTML provides static structure; CSS provides visual states via classes.

```mermaid
flowchart TD
    A[User enters limit in Limit_Input] --> B[Limit_Manager.setLimit]
    B --> C{Valid finite\npositive number?}
    C -- No --> D[Show inline validation error\nLeave limit unchanged]
    C -- Yes --> E[Save to localStorage\nUpdate internal state]
    E --> F[renderBalance]
    F --> G{total >= limit?}
    G -- Yes --> H[Add .balance--over-limit\nShow Warning_Banner]
    G -- No --> I[Remove .balance--over-limit\nHide Warning_Banner]

    J[addTransaction / deleteTransaction] --> K[renderAll]
    K --> F
```

The key design decision is that `renderBalance` becomes the single place responsible for evaluating breach state and updating both the CSS class and the warning banner. This keeps the logic co-located and ensures every render cycle is consistent.

---

## Components and Interfaces

### Limit_Manager (new object inside the IIFE)

```js
const Limit_Manager = {
  STORAGE_KEY: 'expense-visualizer-spending-limit',
  _limit: null,          // null = unset; number = active limit

  getLimit()             // → number | null
  setLimit(value)        // validates, persists, triggers renderBalance
  loadLimit()            // reads from localStorage, validates, sets _limit
  _showError(msg)        // renders inline error next to Limit_Input
  _clearError()          // clears inline error
};
```

### renderBalance (modified)

Extended to call `_applyBreachState(balance, limit)` after updating the text content.

```js
function _applyBreachState(balance, limit) {
  // adds/removes .balance--over-limit on #balance-display
  // shows/hides #limit-warning banner
}
```

### HTML additions (inside `#summary-section`, after `#balance-display`)

```html
<label for="spending-limit">Spending Limit ($)</label>
<input type="number" id="spending-limit" name="spending-limit"
       min="0.01" step="0.01" placeholder="e.g. 500" />
<div id="limit-error" aria-live="polite"></div>
<div id="limit-warning" role="alert" aria-live="polite"></div>
```

The `<button>` to submit the limit uses the `change` / `blur` event on the input, or a small dedicated "Set" button — see Data Models for the chosen approach.

### CSS additions (inside `css/style.css`)

```css
.balance--over-limit {
  color: #dc2626;  /* red-600, matches existing error color */
}
```

Dark-mode variant is not needed because `#dc2626` is legible on both backgrounds, but a custom property override can be added if desired.

---

## Data Models

### Spending Limit state

| Field | Type | Description |
|---|---|---|
| `Limit_Manager._limit` | `number \| null` | In-memory limit; `null` = unset |
| `localStorage['expense-visualizer-spending-limit']` | `string` | Serialized as `JSON.stringify(number)` |

### Limit_Input interaction model

The user types a value and either presses Enter or clicks a "Set Limit" button. Using a dedicated button (rather than relying on `change`/`blur`) is clearer for keyboard users and avoids accidental submissions mid-typing.

```html
<div id="limit-form">
  <label for="spending-limit">Spending Limit ($)</label>
  <input type="number" id="spending-limit" min="0.01" step="0.01" placeholder="e.g. 500" />
  <button type="button" id="set-limit-btn">Set</button>
  <div id="limit-error" aria-live="polite" role="status"></div>
</div>
<div id="limit-warning" role="alert" aria-live="polite"></div>
```

### Warning Banner content

When a breach is active:
```
⚠️ Spending limit of $<limit> exceeded!
```
The limit value is rendered via `escapeHtml` before insertion.

When no breach: the element's `textContent` is set to `''` (empty string), which also satisfies the `aria-hidden` requirement because an empty `role="alert"` is not announced.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Limit validation accepts only finite positive numbers

*For any* value submitted to `Limit_Manager.setLimit`, the limit is updated if and only if the value is a finite, positive number; all other values (zero, negative, NaN, Infinity, empty string) are rejected and the previous limit remains unchanged.

**Validates: Requirements 1.3, 1.4**

---

### Property 2: Spending limit persistence round-trip

*For any* valid positive number set as the spending limit, calling `Limit_Manager.loadLimit()` after the set (simulating a page reload from the same localStorage state) should restore `Limit_Manager.getLimit()` to that same value.

**Validates: Requirements 1.5, 1.6, 4.1, 4.2**

---

### Property 3: Breach visual state matches total vs. limit

*For any* combination of transactions and spending limit, after `renderBalance` is called, the `#balance-display` element has the `.balance--over-limit` class and the `#limit-warning` element has non-empty content if and only if the total spending is greater than or equal to the limit. When no limit is set, neither the class nor the banner content is present.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 5.3**

---

### Property 4: Setting a new limit immediately re-evaluates breach state

*For any* existing set of transactions, setting a new spending limit via `Limit_Manager.setLimit` should cause the breach visual state to reflect the relationship between the current total and the new limit without requiring any additional transaction to be added or removed.

**Validates: Requirements 3.3**

---

### Property 5: Limit value is HTML-escaped in the warning banner

*For any* spending limit value that contains HTML special characters (e.g. `<`, `>`, `"`, `&`), the rendered content of `#limit-warning` should not contain raw unescaped HTML — the characters should appear as their entity equivalents.

**Validates: Requirements 6.4**

---

## Error Handling

| Scenario | Handling |
|---|---|
| User submits non-positive or non-numeric limit | `Limit_Manager._showError` renders message in `#limit-error`; limit unchanged |
| `localStorage` read returns non-finite-positive value | Treat as unset; remove key from storage; no breach state |
| `localStorage` write throws (quota exceeded) | `console.warn`; in-memory limit still active for the session |
| `#spending-limit` or `#limit-warning` not found in DOM | `console.warn` and early return; no crash |

---

## Testing Strategy

### Unit tests

Focus on specific examples and edge cases:

- `Limit_Manager.setLimit` with boundary values: `0`, `-1`, `NaN`, `Infinity`, `0.01`, `100`
- `Limit_Manager.loadLimit` with a valid stored value, an invalid stored value, and no stored value
- `renderBalance` with total exactly equal to limit (boundary: breach), total one cent below limit (no breach), and no limit set
- Warning banner content includes the limit value and is non-empty on breach
- Warning banner content is empty string when no breach

### Property-based tests

Use a property-based testing library (e.g. [fast-check](https://github.com/dubzzz/fast-check) for JavaScript) with a minimum of 100 iterations per property.

Each test is tagged with a comment referencing the design property it validates.
Tag format: `// Feature: spending-limit-highlight, Property <N>: <property_text>`

**Property 1 test** — generate arbitrary values across the full numeric range plus non-numeric strings; assert acceptance iff `isFinite(v) && v > 0`.

**Property 2 test** — generate arbitrary valid limits; call `setLimit`, snapshot localStorage, call `loadLimit` on a fresh `Limit_Manager` instance seeded with that snapshot; assert `getLimit()` equals the original value.

**Property 3 test** — generate arbitrary arrays of positive transaction amounts and an arbitrary limit (or null); call `renderBalance` against a minimal DOM fixture; assert class presence and banner emptiness match `total >= limit`.

**Property 4 test** — generate arbitrary transaction arrays and two arbitrary valid limits; set first limit, then set second limit; assert breach state reflects second limit without any transaction change.

**Property 5 test** — generate arbitrary strings containing HTML special characters as the limit value (coerced to a number that triggers a breach); assert `#limit-warning.textContent` does not contain `<`, `>`, `"`, or `&` as raw characters.
