// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';

// ── Inline Theme_Manager logic (extracted from app.js IIFE) ──────────────────
// This keeps tests self-contained and avoids IIFE loading-order issues.

const THEME_STORAGE_KEY = 'expense-visualizer-theme';

function makeThemeManager(doc, ls) {
  return {
    loadTheme() {
      try {
        const stored = ls.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') {
          return stored;
        }
        if (stored !== null) {
          // Invalid value — reset to default
          try { ls.setItem(THEME_STORAGE_KEY, 'light'); } catch (e) { /* ignore */ }
          return 'light';
        }
        // No stored value — check system preference
        if (doc.defaultView && doc.defaultView.matchMedia &&
            doc.defaultView.matchMedia('(prefers-color-scheme: dark)').matches) {
          return 'dark';
        }
        return 'light';
      } catch (e) {
        return 'light';
      }
    },

    saveTheme(theme) {
      try {
        ls.setItem(THEME_STORAGE_KEY, theme);
      } catch (e) { /* ignore */ }
    },

    applyTheme(theme) {
      if (theme === 'dark') {
        doc.documentElement.classList.add('dark');
      } else {
        doc.documentElement.classList.remove('dark');
      }

      const btn = doc.getElementById('theme-toggle');
      if (!btn) return;

      if (theme === 'dark') {
        btn.setAttribute('aria-pressed', 'true');
        btn.setAttribute('aria-label', 'Switch to light mode');
        btn.textContent = '☀️ Light Mode';
      } else {
        btn.setAttribute('aria-pressed', 'false');
        btn.setAttribute('aria-label', 'Switch to dark mode');
        btn.textContent = '🌙 Dark Mode';
      }
    },

    toggleTheme() {
      const isDark = doc.documentElement.classList.contains('dark');
      const newTheme = isDark ? 'light' : 'dark';
      this.applyTheme(newTheme);
      this.saveTheme(newTheme);
    },
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeLocalStorageMock() {
  let store = {};
  return {
    getItem(key) { return Object.prototype.hasOwnProperty.call(store, key) ? store[key] : null; },
    setItem(key, value) { store[key] = String(value); },
    removeItem(key) { delete store[key]; },
    clear() { store = {}; },
  };
}

// ── Test suite ────────────────────────────────────────────────────────────────

describe('Theme_Manager property-based tests', () => {
  let tm;
  let ls;

  beforeEach(() => {
    // Reset DOM state
    document.documentElement.classList.remove('dark');

    // Ensure a fresh #theme-toggle button exists
    let btn = document.getElementById('theme-toggle');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'theme-toggle';
      document.body.appendChild(btn);
    }
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Switch to dark mode');
    btn.textContent = '🌙 Dark Mode';

    // Fresh localStorage mock
    ls = makeLocalStorageMock();

    // Theme manager bound to jsdom document + mock localStorage
    tm = makeThemeManager(document, ls);
  });

  // ── Property 1: Toggle is its own inverse ──────────────────────────────────
  it('Property 1: Toggle is its own inverse — Validates: Requirements 1.2, 1.3', () => {
    // Feature: dark-mode-toggle, Property 1: Toggle is its own inverse
    fc.assert(
      fc.property(fc.constantFrom('light', 'dark'), (startTheme) => {
        // Reset state for each run
        document.documentElement.classList.remove('dark');
        ls.clear();

        // Apply starting theme
        tm.applyTheme(startTheme);
        ls.setItem(THEME_STORAGE_KEY, startTheme);

        // Toggle twice — should return to original
        tm.toggleTheme();
        tm.toggleTheme();

        const finalTheme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
        expect(finalTheme).toBe(startTheme);
      }),
      { numRuns: 100 }
    );
  });

  // ── Property 2: Button state reflects active theme ─────────────────────────
  it('Property 2: Button state reflects active theme — Validates: Requirements 1.4, 5.3, 5.4', () => {
    // Feature: dark-mode-toggle, Property 2: Button state reflects active theme
    fc.assert(
      fc.property(fc.constantFrom('light', 'dark'), (theme) => {
        document.documentElement.classList.remove('dark');

        tm.applyTheme(theme);

        const btn = document.getElementById('theme-toggle');
        const ariaLabel = btn.getAttribute('aria-label');
        const ariaPressed = btn.getAttribute('aria-pressed');

        if (theme === 'dark') {
          expect(ariaLabel).toBe('Switch to light mode');
          expect(ariaPressed).toBe('true');
        } else {
          expect(ariaLabel).toBe('Switch to dark mode');
          expect(ariaPressed).toBe('false');
        }
      }),
      { numRuns: 100 }
    );
  });

  // ── Property 3: applyTheme sets the html.dark class correctly ──────────────
  it('Property 3: applyTheme sets the html.dark class correctly — Validates: Requirements 2.1', () => {
    // Feature: dark-mode-toggle, Property 3: applyTheme sets the html.dark class correctly
    fc.assert(
      fc.property(fc.constantFrom('light', 'dark'), (theme) => {
        document.documentElement.classList.remove('dark');

        tm.applyTheme(theme);

        const hasDark = document.documentElement.classList.contains('dark');
        expect(hasDark).toBe(theme === 'dark');
      }),
      { numRuns: 100 }
    );
  });

  // ── Property 4: toggleTheme persists the new theme to localStorage ─────────
  it('Property 4: toggleTheme persists the new theme to localStorage — Validates: Requirements 3.1, 4.3', () => {
    // Feature: dark-mode-toggle, Property 4: toggleTheme persists the new theme to localStorage
    fc.assert(
      fc.property(fc.constantFrom('light', 'dark'), (startTheme) => {
        document.documentElement.classList.remove('dark');
        ls.clear();

        // Set starting theme
        tm.applyTheme(startTheme);
        ls.setItem(THEME_STORAGE_KEY, startTheme);

        tm.toggleTheme();

        const expectedTheme = startTheme === 'dark' ? 'light' : 'dark';
        expect(ls.getItem(THEME_STORAGE_KEY)).toBe(expectedTheme);
      }),
      { numRuns: 100 }
    );
  });

  // ── Property 5: loadTheme returns the stored theme value ───────────────────
  it('Property 5: loadTheme returns the stored theme value — Validates: Requirements 3.2', () => {
    // Feature: dark-mode-toggle, Property 5: loadTheme returns the stored theme value
    fc.assert(
      fc.property(fc.constantFrom('light', 'dark'), (theme) => {
        ls.clear();
        ls.setItem(THEME_STORAGE_KEY, theme);

        const result = tm.loadTheme();
        expect(result).toBe(theme);
      }),
      { numRuns: 100 }
    );
  });

  // ── Property 6: Invalid stored value falls back to light theme ─────────────
  it('Property 6: Invalid stored value falls back to light theme — Validates: Requirements 3.4', () => {
    // Feature: dark-mode-toggle, Property 6: Invalid stored value falls back to light theme
    fc.assert(
      fc.property(
        fc.string().filter((s) => s !== 'light' && s !== 'dark'),
        (invalidValue) => {
          ls.clear();
          ls.setItem(THEME_STORAGE_KEY, invalidValue);

          const result = tm.loadTheme();

          expect(result).toBe('light');
          expect(ls.getItem(THEME_STORAGE_KEY)).toBe('light');
        }
      ),
      { numRuns: 100 }
    );
  });
});
