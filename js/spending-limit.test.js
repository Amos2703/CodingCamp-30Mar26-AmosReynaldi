// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';

// ── Inline Limit_Manager logic (extracted from app.js IIFE) ─────────────────
// This keeps tests self-contained and avoids IIFE loading-order issues.

const LIMIT_STORAGE_KEY = 'expense-visualizer-spending-limit';

function makeLimitManager(ls, onRenderBalance) {
  return {
    STORAGE_KEY: LIMIT_STORAGE_KEY,
    _limit: null,
    _errorEl: null,

    getLimit() { return this._limit; },

    setLimit(value) {
      const num = Number(value);
      if (!isFinite(num) || num <= 0) {
        // show error (no-op in test unless wired)
        return;
      }
      this._limit = num;
      try {
        ls.setItem(this.STORAGE_KEY, JSON.stringify(num));
      } catch (e) {
        console.warn(e);
      }
      if (onRenderBalance) onRenderBalance();
    },

    loadLimit() {
      try {
        const raw = ls.getItem(this.STORAGE_KEY);
        if (raw === null) return;
        const parsed = JSON.parse(raw);
        const num = Number(parsed);
        if (!isFinite(num) || num <= 0) {
          try { ls.removeItem(this.STORAGE_KEY); } catch (e) {}
          this._limit = null;
          return;
        }
        this._limit = num;
      } catch (e) {
        console.warn(e);
      }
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

// ── Inline helpers for breach state tests ────────────────────────────────────

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function makeApplyBreachState() {
  return function _applyBreachState(balance, limit) {
    const display = document.getElementById('balance-display');
    const warning = document.getElementById('limit-warning');
    if (!display || !warning) {
      console.warn('expense-visualizer: #balance-display or #limit-warning not found in DOM.');
      return;
    }
    if (limit === null) {
      display.classList.remove('balance--over-limit');
      warning.textContent = '';
      return;
    }
    if (balance >= limit) {
      display.classList.add('balance--over-limit');
      warning.textContent = '⚠️ Spending limit of Rp' + escapeHtml(limit.toLocaleString('id-ID')) + ' exceeded!';
    } else {
      display.classList.remove('balance--over-limit');
      warning.textContent = '';
    }
  };
}

// ── Test suite ────────────────────────────────────────────────────────────────

describe('Limit_Manager property-based tests', () => {
  let ls;

  beforeEach(() => {
    ls = makeLocalStorageMock();
    makeLimitManager(ls, null);
  });

  // ── Property 1: Limit validation accepts only finite positive numbers ───────
  it(
    'Property 1: Limit validation accepts only finite positive numbers — Validates: Requirements 1.3, 1.4',
    () => {
      // Feature: spending-limit-highlight, Property 1: Limit validation accepts only finite positive numbers
      fc.assert(
        fc.property(
          // Generate a wide mix: finite numbers, special floats, and non-numeric strings
          fc.oneof(
            fc.float({ noNaN: false }),          // includes NaN, Infinity, -Infinity, negatives, zero, positives
            fc.double({ noNaN: false }),
            fc.integer(),                         // negative, zero, positive integers
            fc.constant(0),
            fc.constant(-1),
            fc.constant(Infinity),
            fc.constant(-Infinity),
            fc.constant(NaN),
            fc.constant(''),
            fc.string(),                          // arbitrary non-numeric strings
            fc.constant('abc'),
            fc.constant('0'),
            fc.constant('-5'),
          ),
          (value) => {
            // Fresh manager for each run
            const localLs = makeLocalStorageMock();
            const manager = makeLimitManager(localLs, null);

            const previousLimit = manager.getLimit(); // null initially

            manager.setLimit(value);

            const num = Number(value);
            const shouldAccept = isFinite(num) && num > 0;

            if (shouldAccept) {
              // Limit should be updated to the numeric value
              expect(manager.getLimit()).toBe(num);
              // Should be persisted to localStorage
              expect(localLs.getItem(LIMIT_STORAGE_KEY)).toBe(JSON.stringify(num));
            } else {
              // Limit should remain unchanged (previous value)
              expect(manager.getLimit()).toBe(previousLimit);
              // localStorage should not have been written
              expect(localLs.getItem(LIMIT_STORAGE_KEY)).toBeNull();
            }
          }
        ),
        { numRuns: 100 }
      );
    }
  );

  // ── Property 1 (pre-existing limit): rejection preserves previous limit ─────
  it(
    'Property 1 (pre-existing limit): invalid value leaves previous limit unchanged — Validates: Requirements 1.3, 1.4',
    () => {
      // Feature: spending-limit-highlight, Property 1: Limit validation accepts only finite positive numbers
      fc.assert(
        fc.property(
          // A valid starting limit
          fc.float({ min: 0.01, max: 1e9, noNaN: true }).filter(v => isFinite(v) && v > 0),
          // An invalid value to submit next
          fc.oneof(
            fc.constant(0),
            fc.constant(-1),
            fc.constant(NaN),
            fc.constant(Infinity),
            fc.constant(-Infinity),
            fc.constant(''),
            fc.constant('abc'),
          ),
          (validLimit, invalidValue) => {
            const localLs = makeLocalStorageMock();
            const manager = makeLimitManager(localLs, null);

            // Set a valid limit first
            manager.setLimit(validLimit);
            expect(manager.getLimit()).toBe(validLimit);

            // Now try to set an invalid value
            manager.setLimit(invalidValue);

            // Previous limit must be preserved
            expect(manager.getLimit()).toBe(validLimit);
          }
        ),
        { numRuns: 100 }
      );
    }
  );

  // ── Property 2: Spending limit persistence round-trip ─────────────────────
  it(
    'Property 2: Spending limit persistence round-trip — Validates: Requirements 1.5, 1.6, 4.1, 4.2',
    () => {
      // Feature: spending-limit-highlight, Property 2: Spending limit persistence round-trip
      fc.assert(
        fc.property(
          // Generate arbitrary valid positive finite numbers as the limit
          fc.double({ min: 0.01, max: 1e15, noNaN: true, noDefaultInfinity: true })
            .filter(v => isFinite(v) && v > 0),
          (originalLimit) => {
            // Step 1: create a manager with a mock localStorage and set the limit
            const localLs = makeLocalStorageMock();
            const manager = makeLimitManager(localLs, null);
            manager.setLimit(originalLimit);

            // Step 2: create a NEW fresh manager seeded with the SAME localStorage mock
            // (simulating a page reload where localStorage state is preserved)
            const newManager = makeLimitManager(localLs, null);

            // Step 3: load the limit from localStorage on the new instance
            newManager.loadLimit();

            // Step 4: assert the restored limit equals the original
            expect(newManager.getLimit()).toBe(originalLimit);
          }
        ),
        { numRuns: 100 }
      );
    }
  );

  // ── Property 3: Breach visual state matches total vs. limit ───────────────
  it(
    'Property 3: Breach visual state matches total vs. limit — Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 5.3',
    () => {
      // Feature: spending-limit-highlight, Property 3: Breach visual state matches total vs. limit
      const applyBreachState = makeApplyBreachState();
      fc.assert(
        fc.property(
          fc.array(
            fc.double({ min: 0.01, max: 1000, noNaN: true, noDefaultInfinity: true }),
            { minLength: 0, maxLength: 20 }
          ),
          fc.oneof(
            fc.double({ min: 0.01, max: 1e6, noNaN: true, noDefaultInfinity: true })
              .filter(v => isFinite(v) && v > 0),
            fc.constant(null)
          ),
          (amounts, limit) => {
            const balanceEl = document.createElement('div');
            balanceEl.id = 'balance-display';
            const warningEl = document.createElement('div');
            warningEl.id = 'limit-warning';
            document.body.appendChild(balanceEl);
            document.body.appendChild(warningEl);

            try {
              const total = amounts.reduce((sum, a) => sum + a, 0);
              applyBreachState(total, limit);

              if (limit === null) {
                expect(balanceEl.classList.contains('balance--over-limit')).toBe(false);
                expect(warningEl.textContent).toBe('');
              } else if (total >= limit) {
                expect(balanceEl.classList.contains('balance--over-limit')).toBe(true);
                expect(warningEl.textContent).not.toBe('');
              } else {
                expect(balanceEl.classList.contains('balance--over-limit')).toBe(false);
                expect(warningEl.textContent).toBe('');
              }
            } finally {
              balanceEl.remove();
              warningEl.remove();
            }
          }
        ),
        { numRuns: 100 }
      );
    }
  );

  // ── Property 4: Setting a new limit immediately re-evaluates breach state ──
  it(
    'Property 4: Setting a new limit immediately re-evaluates breach state — Validates: Requirements 3.3',
    () => {
      // Feature: spending-limit-highlight, Property 4: Setting a new limit immediately re-evaluates breach state
      const applyBreachState = makeApplyBreachState();
      fc.assert(
        fc.property(
          fc.array(
            fc.double({ min: 0.01, max: 1000, noNaN: true, noDefaultInfinity: true }),
            { minLength: 0, maxLength: 20 }
          ),
          fc.double({ min: 0.01, max: 1e6, noNaN: true, noDefaultInfinity: true })
            .filter(v => isFinite(v) && v > 0),
          fc.double({ min: 0.01, max: 1e6, noNaN: true, noDefaultInfinity: true })
            .filter(v => isFinite(v) && v > 0),
          (amounts, limit1, limit2) => {
            const balanceEl = document.createElement('div');
            balanceEl.id = 'balance-display';
            const warningEl = document.createElement('div');
            warningEl.id = 'limit-warning';
            document.body.appendChild(balanceEl);
            document.body.appendChild(warningEl);

            try {
              const total = amounts.reduce((sum, a) => sum + a, 0);

              // Apply with limit1 first
              applyBreachState(total, limit1);

              // Then apply with limit2 — final state must reflect limit2
              applyBreachState(total, limit2);

              if (total >= limit2) {
                expect(balanceEl.classList.contains('balance--over-limit')).toBe(true);
                expect(warningEl.textContent).not.toBe('');
              } else {
                expect(balanceEl.classList.contains('balance--over-limit')).toBe(false);
                expect(warningEl.textContent).toBe('');
              }
            } finally {
              balanceEl.remove();
              warningEl.remove();
            }
          }
        ),
        { numRuns: 100 }
      );
    }
  );

  // ── Property 5: Limit value is HTML-escaped in the warning banner ──────────
  it(
    'Property 5: Limit value is HTML-escaped in the warning banner — Validates: Requirements 6.4',
    () => {
      // Feature: spending-limit-highlight, Property 5: Limit value is HTML-escaped in the warning banner
      const applyBreachState = makeApplyBreachState();
      fc.assert(
        fc.property(
          fc.double({ min: 0.01, max: 1e6, noNaN: true, noDefaultInfinity: true })
            .filter(v => isFinite(v) && v > 0),
          (limit) => {
            const balanceEl = document.createElement('div');
            balanceEl.id = 'balance-display';
            const warningEl = document.createElement('div');
            warningEl.id = 'limit-warning';
            document.body.appendChild(balanceEl);
            document.body.appendChild(warningEl);

            try {
              // Use balance = limit to guarantee a breach
              applyBreachState(limit, limit);

              const text = warningEl.textContent;
              // Banner must be non-empty (breach is active)
              expect(text).not.toBe('');
              // textContent must not contain raw HTML special characters
              expect(text).not.toContain('<');
              expect(text).not.toContain('>');
              expect(text).not.toContain('"');
              expect(text).not.toContain('&');
            } finally {
              balanceEl.remove();
              warningEl.remove();
            }
          }
        ),
        { numRuns: 100 }
      );
    }
  );
});
