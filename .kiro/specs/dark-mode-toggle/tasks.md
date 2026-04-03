# Implementation Plan: Dark Mode Toggle

## Overview

Implement a light/dark theme toggle entirely within the three existing files (`index.html`, `css/style.css`, `js/app.js`). CSS custom properties drive all colors; a `Theme_Manager` object inside the existing IIFE handles runtime logic; an inline `<script>` in `<head>` prevents flash-of-wrong-theme.

## Tasks

- [x] 1. Add CSS custom property tokens to style.css
  - Declare `:root` block with all `--color-*` variables (light theme values)
  - Declare `html.dark` block overriding every `--color-*` variable with dark theme values
  - Replace every hard-coded color value in the existing rules with the corresponding `var(--color-*)` reference (body background, header, section cards, form inputs, list items, muted text, balance display, delete button, scrollbar track/thumb)
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 6.2_

- [x] 2. Add toggle button and FOWT-prevention script to index.html
  - [x] 2.1 Add inline theme-init `<script>` as the last element inside `<head>`
    - Read `localStorage.getItem('expense-visualizer-theme')`; validate against `'light'`/`'dark'`; fall back to `prefers-color-scheme` then `'light'`
    - Call `document.documentElement.classList.add('dark')` when resolved theme is `'dark'`
    - _Requirements: 3.2, 4.1, 4.2, 6.4_
  - [x] 2.2 Add `<button id="theme-toggle">` to the `<header>` in `<body>`
    - Native `<button type="button">` with `aria-label="Switch to dark mode"` and `aria-pressed="false"`
    - Initial visible label `🌙 Dark Mode`
    - _Requirements: 1.1, 5.1, 5.2, 6.3_

- [x] 3. Implement Theme_Manager inside js/app.js IIFE
  - [x] 3.1 Add `THEME_STORAGE_KEY` constant and `Theme_Manager` object with `loadTheme()`, `saveTheme()`, `applyTheme()`, `toggleTheme()`
    - `loadTheme()`: reads LS, validates `'light'`/`'dark'`, falls back to `prefers-color-scheme` then `'light'`; invalid values reset to `'light'` and overwrite LS
    - `saveTheme(theme)`: wraps `localStorage.setItem` in `try/catch`
    - `applyTheme(theme)`: toggles `document.documentElement.classList` for `'dark'`; updates `#theme-toggle` `aria-label` and `aria-pressed`; guards against null button with `console.warn`
    - `toggleTheme()`: reads current theme, flips it, calls `applyTheme` then `saveTheme`
    - _Requirements: 1.2, 1.3, 1.4, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 5.3, 5.4, 6.1_
  - [x] 3.2 Wire Theme_Manager into `init()`
    - Call `Theme_Manager.applyTheme(Theme_Manager.loadTheme())` at the start of `init()`
    - Add click event listener on `#theme-toggle` that calls `Theme_Manager.toggleTheme()`
    - Expose `Theme_Manager` on `window._expenseApp` for testing
    - _Requirements: 1.2, 1.3, 3.2, 6.1_
  - [x] 3.3 Write property test for toggle round-trip (Property 1)
    - **Property 1: Toggle is its own inverse**
    - **Validates: Requirements 1.2, 1.3**
    - Use `fc.constantFrom('light', 'dark')` as starting theme; call `toggleTheme()` twice; assert final theme equals starting theme
    - Tag: `// Feature: dark-mode-toggle, Property 1: Toggle is its own inverse`
  - [x] 3.4 Write property test for button state after applyTheme (Property 2)
    - **Property 2: Button state reflects active theme**
    - **Validates: Requirements 1.4, 5.3, 5.4**
    - Use `fc.constantFrom('light', 'dark')`; call `applyTheme(theme)`; assert `aria-label` describes opposite action and `aria-pressed` equals `"true"` iff `theme === 'dark'`
    - Tag: `// Feature: dark-mode-toggle, Property 2: Button state reflects active theme`
  - [x] 3.5 Write property test for html.dark class after applyTheme (Property 3)
    - **Property 3: applyTheme sets the html.dark class correctly**
    - **Validates: Requirements 2.1**
    - Use `fc.constantFrom('light', 'dark')`; call `applyTheme(theme)`; assert `document.documentElement.classList.contains('dark')` iff `theme === 'dark'`
    - Tag: `// Feature: dark-mode-toggle, Property 3: applyTheme sets the html.dark class correctly`
  - [x] 3.6 Write property test for localStorage value after toggleTheme (Property 4)
    - **Property 4: toggleTheme persists the new theme to localStorage**
    - **Validates: Requirements 3.1, 4.3**
    - Use `fc.constantFrom('light', 'dark')`; call `toggleTheme()`; assert `localStorage.getItem('expense-visualizer-theme')` equals the flipped theme
    - Tag: `// Feature: dark-mode-toggle, Property 4: toggleTheme persists the new theme to localStorage`
  - [x] 3.7 Write property test for loadTheme returning stored value (Property 5)
    - **Property 5: loadTheme returns the stored theme value**
    - **Validates: Requirements 3.2**
    - Use `fc.constantFrom('light', 'dark')`; write to LS; call `loadTheme()`; assert return value equals stored value
    - Tag: `// Feature: dark-mode-toggle, Property 5: loadTheme returns the stored theme value`
  - [x] 3.8 Write property test for invalid stored value fallback (Property 6)
    - **Property 6: Invalid stored value falls back to light theme**
    - **Validates: Requirements 3.4**
    - Use `fc.string().filter(s => s !== 'light' && s !== 'dark')`; write to LS; call `loadTheme()`; assert return value is `'light'` and LS is overwritten with `'light'`
    - Tag: `// Feature: dark-mode-toggle, Property 6: Invalid stored value falls back to light theme`

- [x] 4. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Style the toggle button in style.css
  - Add `#theme-toggle` rule: position it in the header (flex row, push to right), set padding, border-radius, font-size, cursor, transition
  - Add `html.dark #theme-toggle` override using `var(--color-*)` tokens for background and color
  - Ensure focus-visible ring is visible in both themes
  - _Requirements: 1.1, 2.2, 5.1, 6.2_

- [x] 6. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property tests use fast-check; each must run a minimum of 100 iterations
- All color changes flow through `var(--color-*)` tokens — no JS color logic
- `html.dark` (not `body.dark`) is used throughout because the inline script runs before `<body>` exists
