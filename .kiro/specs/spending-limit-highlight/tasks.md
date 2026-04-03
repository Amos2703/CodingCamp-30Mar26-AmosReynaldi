# Implementation Plan: Spending Limit Highlight

## Overview

Extend the existing single-page app by adding a `Limit_Manager` object inside the `js/app.js` IIFE, wiring it into `renderBalance`, adding the required HTML elements to `index.html`, and adding the breach CSS class to `css/style.css`. No new files are created.

## Tasks

- [x] 1. Add HTML structure for spending limit UI
  - Add `#limit-form` block (label, `#spending-limit` input, `#set-limit-btn` button, `#limit-error` div) inside `#summary-section` after `#balance-display`
  - Add `#limit-warning` div with `role="alert"` and `aria-live="polite"` after `#limit-form`
  - Ensure label `for` matches input `id` for accessibility
  - _Requirements: 1.1, 5.1, 5.2, 5.3, 5.4, 6.3_

- [x] 2. Add breach CSS class to `css/style.css`
  - Add `.balance--over-limit { color: #dc2626; }` rule in the Balance Display section
  - _Requirements: 2.1, 6.2_

- [x] 3. Implement `Limit_Manager` in `js/app.js`
  - [x] 3.1 Add `Limit_Manager` object inside the IIFE with `STORAGE_KEY`, `_limit`, `getLimit`, `setLimit`, `loadLimit`, `_showError`, `_clearError`
    - `setLimit(value)` validates finite positive number, persists to localStorage, calls `renderBalance`
    - `loadLimit()` reads from localStorage, validates, sets `_limit`; on invalid value removes the key and leaves `_limit` as `null`
    - `_showError(msg)` / `_clearError()` write to `#limit-error`
    - localStorage write failures are caught and `console.warn`-ed; in-memory limit remains active
    - _Requirements: 1.3, 1.4, 1.5, 4.1, 4.2, 4.3, 4.4, 6.1, 6.4_

  - [x] 3.2 Write property test for `Limit_Manager.setLimit` validation (Property 1)
    - **Property 1: Limit validation accepts only finite positive numbers**
    - **Validates: Requirements 1.3, 1.4**

  - [x] 3.3 Write property test for spending limit persistence round-trip (Property 2)
    - **Property 2: Spending limit persistence round-trip**
    - **Validates: Requirements 1.5, 1.6, 4.1, 4.2**

- [x] 4. Extend `renderBalance` with breach state logic
  - [x] 4.1 Add `_applyBreachState(balance, limit)` helper that adds/removes `.balance--over-limit` on `#balance-display` and sets/clears `#limit-warning` text content using `escapeHtml`
    - When no limit is set (`null`), remove class and empty banner
    - When `balance >= limit`, add class and set banner to `⚠️ Spending limit of $<limit> exceeded!`
    - When `balance < limit`, remove class and empty banner
    - Guard against missing DOM elements with `console.warn` and early return
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 5.3, 6.4_

  - [x] 4.2 Call `_applyBreachState(computeBalance(), Limit_Manager.getLimit())` at the end of `renderBalance`
    - _Requirements: 3.1, 3.2_

  - [x] 4.3 Write property test for breach visual state (Property 3)
    - **Property 3: Breach visual state matches total vs. limit**
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 5.3**

  - [x] 4.4 Write property test for immediate re-evaluation on new limit (Property 4)
    - **Property 4: Setting a new limit immediately re-evaluates breach state**
    - **Validates: Requirements 3.3**

  - [x] 4.5 Write property test for HTML escaping in warning banner (Property 5)
    - **Property 5: Limit value is HTML-escaped in the warning banner**
    - **Validates: Requirements 6.4**

- [x] 5. Wire up event listeners and init in `js/app.js`
  - Attach click handler on `#set-limit-btn` that reads `#spending-limit` value and calls `Limit_Manager.setLimit`
  - Call `Limit_Manager.loadLimit()` in `init()` before `renderAll()`, and populate `#spending-limit` input with stored value if present
  - Expose `Limit_Manager` on `window._expenseApp` for testing
  - _Requirements: 1.2, 1.6, 3.3, 4.2, 6.1_

- [x] 6. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
