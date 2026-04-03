# Design Document — Dark Mode Toggle

## Overview

This feature adds a light/dark theme toggle to the Expense & Budget Visualizer. The implementation is intentionally minimal: no new files, no build step, no external libraries. All changes land in the three existing files (`index.html`, `css/style.css`, `js/app.js`).

The chosen approach is the **body-class + CSS custom properties** pattern, which is the industry-standard technique for vanilla-JS theming:

- A single class (`dark`) on `<body>` gates all dark-theme overrides.
- CSS custom properties (variables) declared on `:root` and overridden under `body.dark` drive every color in the UI from one place.
- A tiny inline `<script>` in `<head>` reads Local Storage and stamps the class synchronously, eliminating any flash-of-wrong-theme (FOWT).
- A `Theme_Manager` object inside the existing IIFE handles all runtime logic.

---

## Architecture

```mermaid
sequenceDiagram
    participant Browser
    participant InlineScript as Inline <script> (head)
    participant CSS as style.css
    participant JS as app.js (IIFE)
    participant LS as localStorage

    Browser->>InlineScript: Parse <head>
    InlineScript->>LS: read 'expense-visualizer-theme'
    InlineScript->>Browser: document.body.classList.add('dark') (if needed)
    Browser->>CSS: Apply styles (body.dark already set — no FOWT)
    Browser->>JS: DOMContentLoaded → init()
    JS->>JS: Theme_Manager.loadTheme()
    JS->>Browser: sync button aria-label / aria-pressed
    Browser->>JS: user clicks toggle button
    JS->>JS: Theme_Manager.toggleTheme()
    JS->>Browser: toggle body.dark class
    JS->>LS: saveTheme(theme)
    JS->>Browser: update button aria-label / aria-pressed
```

### Key design decisions

| Decision | Choice | Rationale |
|---|---|---|
| Theme gating | `body.dark` class | Single selector gates all overrides; easy to reason about |
| Color tokens | CSS custom properties on `:root` | One place to change any color; no JS color logic |
| Persistence | `localStorage` key `expense-visualizer-theme` | Consistent with existing `STORAGE_KEY` naming convention |
| FOWT prevention | Inline `<script>` in `<head>` | Runs synchronously before first paint; no render-blocking CSS hacks needed |
| System preference | `prefers-color-scheme` media query | Checked only when no stored value exists (first visit) |
| JS placement | Inside existing IIFE | Satisfies Requirement 6.1; no new files |

---

## Components and Interfaces

### 1. Inline theme-init script (`index.html` `<head>`)

A small, self-contained script that runs before any CSS is painted:

```js
(function () {
  var stored = localStorage.getItem('expense-visualizer-theme');
  var theme = stored === 'dark' || stored === 'light'
    ? stored
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  if (theme === 'dark') document.documentElement.classList.add('dark');
})();
```

> Note: the class is applied to `<html>` (not `<body>`) at this point because `<body>` does not yet exist in the DOM. CSS selectors use `body.dark` but the inline script targets `html.dark` — the CSS must therefore use `html.dark body` or we apply the class to `<html>` and write selectors accordingly. The simpler approach (used here) is to apply the class to `<html>` and write all CSS overrides as `html.dark <selector>`. Alternatively, we move the inline script to just before `</body>` — but that reintroduces FOWT. **Resolution**: apply class to `<html>`, write CSS as `html.dark` prefix. The JS `Theme_Manager` at runtime toggles `document.documentElement.classList` for consistency.

### 2. Toggle Button (`index.html` `<header>`)

```html
<button
  id="theme-toggle"
  type="button"
  aria-label="Switch to dark mode"
  aria-pressed="false"
>🌙 Dark Mode</button>
```

- Native `<button>` — keyboard-focusable, activatable via Enter/Space.
- `aria-pressed` reflects whether dark mode is currently active.
- `aria-label` describes the *next* action (what will happen on click).

### 3. Theme_Manager (inside `js/app.js` IIFE)

```
Theme_Manager
  THEME_STORAGE_KEY : string  = 'expense-visualizer-theme'
  loadTheme()       : string  — reads LS, validates, falls back to system pref or 'light'
  saveTheme(theme)  : void    — writes validated theme string to LS
  applyTheme(theme) : void    — toggles html.dark class; updates button aria attrs
  toggleTheme()     : void    — reads current theme, flips it, calls applyTheme + saveTheme
```

`loadTheme` is called once during `init()`. `toggleTheme` is wired to the button's `click` event.

### 4. CSS Theme Tokens (`css/style.css`)

All colors are lifted into CSS custom properties. Dark overrides live under `html.dark`:

```css
:root {
  --color-bg:          #f8fafc;
  --color-surface:     #ffffff;
  --color-border:      #e2e8f0;
  --color-text:        #1e293b;
  --color-text-muted:  #64748b;
  --color-header-bg:   #1e293b;
  --color-header-text: #f8fafc;
  --color-input-bg:    #f8fafc;
  --color-item-bg:     #f8fafc;
}

html.dark {
  --color-bg:          #0f172a;
  --color-surface:     #1e293b;
  --color-border:      #334155;
  --color-text:        #f1f5f9;
  --color-text-muted:  #94a3b8;
  --color-header-bg:   #020617;
  --color-header-text: #f1f5f9;
  --color-input-bg:    #0f172a;
  --color-item-bg:     #0f172a;
}
```

Existing hard-coded color values in `style.css` are replaced with `var(--color-*)` references.

---

## Data Models

### Theme value

```
type Theme = 'light' | 'dark'
```

Only these two string literals are valid. Any other value read from Local Storage is treated as invalid and replaced with the default.

### Local Storage entry

| Key | Type | Valid values | Default |
|---|---|---|---|
| `expense-visualizer-theme` | string | `"light"`, `"dark"` | `"light"` (or `"dark"` if `prefers-color-scheme: dark` on first visit) |

### Button state model

| Theme active | `aria-pressed` | `aria-label` | Visible label |
|---|---|---|---|
| `light` | `"false"` | `"Switch to dark mode"` | `🌙 Dark Mode` |
| `dark` | `"true"` | `"Switch to light mode"` | `☀️ Light Mode` |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Toggle is its own inverse

*For any* starting theme (`'light'` or `'dark'`), calling `toggleTheme()` twice in succession should return the app to the original theme — i.e. the theme value after two toggles equals the theme value before any toggle.

**Validates: Requirements 1.2, 1.3**

---

### Property 2: Button state reflects active theme

*For any* theme value passed to `applyTheme(theme)`, the toggle button's `aria-label` should describe switching *to* the opposite theme, and `aria-pressed` should equal `"true"` when `theme === 'dark'` and `"false"` when `theme === 'light'`.

**Validates: Requirements 1.4, 5.3, 5.4**

---

### Property 3: applyTheme sets the html.dark class correctly

*For any* theme value, after `applyTheme(theme)` is called, `document.documentElement.classList.contains('dark')` should be `true` if and only if `theme === 'dark'`.

**Validates: Requirements 2.1**

---

### Property 4: toggleTheme persists the new theme to localStorage

*For any* starting theme, after `toggleTheme()` is called, the value stored in `localStorage` under `'expense-visualizer-theme'` should equal the newly active theme (the opposite of the starting theme).

**Validates: Requirements 3.1, 4.3**

---

### Property 5: loadTheme returns the stored theme value

*For any* valid theme string (`'light'` or `'dark'`) written to `localStorage` under `'expense-visualizer-theme'`, calling `loadTheme()` should return that exact string.

**Validates: Requirements 3.2**

---

### Property 6: Invalid stored value falls back to light theme

*For any* string that is not `'light'` or `'dark'` stored in `localStorage` under `'expense-visualizer-theme'`, calling `loadTheme()` should return `'light'` and overwrite the invalid value in `localStorage` with `'light'`.

**Validates: Requirements 3.4**

---

## Error Handling

| Scenario | Handling |
|---|---|
| `localStorage` unavailable (private browsing, quota exceeded) | Wrap all `localStorage` calls in `try/catch`; fall back to in-memory theme state for the session |
| Invalid theme value in `localStorage` | `loadTheme()` detects non-`'light'`/`'dark'` value, resets to `'light'`, overwrites storage (Requirement 3.4) |
| `prefers-color-scheme` not supported | `window.matchMedia` call wrapped in a guard; falls back to `'light'` if the API is absent |
| Toggle button not found in DOM | `applyTheme` / `toggleTheme` guard against a `null` button reference with an early return and a `console.warn` |

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:

- **Unit tests** cover specific examples, edge cases, and integration points.
- **Property-based tests** verify universal invariants across many generated inputs.

### Unit Tests (specific examples)

- Button is a native `<button>` element present in the header (Requirements 5.1, 6.3).
- Button has a non-empty `aria-label` on initial render (Requirement 5.2).
- System preference detection: when `matchMedia('(prefers-color-scheme: dark)')` returns `true` and `localStorage` is empty, `loadTheme()` returns `'dark'` (Requirements 4.1, 4.2).
- `localStorage` write failure is handled gracefully without throwing.

### Property-Based Tests

Use **fast-check** (JavaScript property-based testing library).

Each property test must run a minimum of **100 iterations**.

Each test must be tagged with a comment in the format:
`// Feature: dark-mode-toggle, Property <N>: <property_text>`

| Test | Property | Iterations |
|---|---|---|
| Toggle round-trip | Property 1 | 100 |
| Button state after applyTheme | Property 2 | 100 |
| html.dark class after applyTheme | Property 3 | 100 |
| localStorage value after toggleTheme | Property 4 | 100 |
| loadTheme returns stored value | Property 5 | 100 |
| Invalid value falls back to light | Property 6 | 100 |

**Generator notes**:
- For Properties 1–4: generate a random starting theme by sampling from `fc.constantFrom('light', 'dark')`.
- For Property 5: generate valid theme strings with `fc.constantFrom('light', 'dark')`.
- For Property 6: generate arbitrary strings that are not `'light'` or `'dark'` using `fc.string().filter(s => s !== 'light' && s !== 'dark')`.
