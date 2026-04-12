(function () {
  'use strict';

  const STORAGE_KEY = 'expense-visualizer-transactions';
  const CATEGORIES_KEY = 'expense-visualizer-categories';

  let transactions = [];
  let chartInstance = null;

  // ── Active month (YYYY-MM) ────────────────────────────────────────────────
  var activeMonth = ''; // set on init to current month

  // ── Default & custom categories ───────────────────────────────────────────

  const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

  // Palette of colors assigned round-robin to categories
  const COLOR_PALETTE = [
    '#f97316', '#3b82f6', '#a855f7', '#10b981',
    '#f59e0b', '#ef4444', '#06b6d4', '#84cc16',
    '#ec4899', '#6366f1',
  ];

  let categories = [];

  function loadCategories() {
    try {
      var raw = localStorage.getItem(CATEGORIES_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          categories = parsed;
          return;
        }
      }
    } catch (e) { /* ignore */ }
    categories = DEFAULT_CATEGORIES.slice();
  }

  function saveCategories() {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    } catch (e) {
      console.warn('expense-visualizer: failed to save categories.', e);
    }
  }

  function getCategoryColor(cat) {
    var idx = categories.indexOf(cat);
    return COLOR_PALETTE[idx % COLOR_PALETTE.length] || '#94a3b8';
  }

  // ── Storage ──────────────────────────────────────────────────────────────

  function loadTransactions() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch (e) {
      console.warn('expense-visualizer: failed to parse stored transactions, resetting.', e);
      return [];
    }
  }

  function saveTransactions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch (e) {
      console.warn('expense-visualizer: localStorage quota exceeded, data not persisted.', e);
    }
  }

  // ── Mutations ─────────────────────────────────────────────────────────────

  function addTransaction(name, amount, category, date) {
    var id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).slice(2);
    transactions.push({ id: id, name: name, amount: amount, category: category, date: date });
    saveTransactions();
    renderAll();
  }

  function deleteTransaction(id) {
    transactions = transactions.filter(function (t) { return t.id !== id; });
    saveTransactions();
    renderAll();
  }

  // ── Computations ──────────────────────────────────────────────────────────

  function computeBalance() {
    return getMonthTransactions().reduce(function (sum, t) { return sum + t.amount; }, 0);
  }

  function computeCategoryTotals() {
    var totals = {};
    getMonthTransactions().forEach(function (t) {
      totals[t.category] = (totals[t.category] || 0) + t.amount;
    });
    return totals;
  }

  // ── Render: Category select & manager ────────────────────────────────────

  function renderCategorySelect() {
    var select = document.getElementById('category');
    var current = select.value;
    select.innerHTML = '<option value="">Select a category</option>';    categories.forEach(function (cat) {
      var opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      if (cat === current) opt.selected = true;
      select.appendChild(opt);
    });
  }

  function renderCategoryManager() {
    var list = document.getElementById('category-list');
    list.innerHTML = '';
    var usedCats = {};
    transactions.forEach(function (t) { usedCats[t.category] = true; });

    categories.forEach(function (cat) {
      var row = document.createElement('div');
      row.className = 'category-row';

      var badge = document.createElement('span');
      badge.className = 'category-badge';
      badge.style.background = getCategoryColor(cat);
      badge.textContent = cat;

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'category-delete-btn';
      delBtn.setAttribute('aria-label', 'Delete category ' + cat);
      delBtn.textContent = '✕';
      if (usedCats[cat]) {
        delBtn.disabled = true;
        delBtn.title = 'Category is still in use';
      }
      delBtn.addEventListener('click', function () {
        deleteCategory(cat);
      });

      row.appendChild(badge);
      row.appendChild(delBtn);
      list.appendChild(row);
    });
  }

  function renderLimitInputs() {
    var container = document.getElementById('limit-inputs');
    container.innerHTML = '';
    categories.forEach(function (cat) {
      var label = document.createElement('label');
      label.setAttribute('for', 'limit-' + cat.toLowerCase());
      label.textContent = cat + ' Limit (Rp)';

      var input = document.createElement('input');
      input.type = 'number';
      input.id = 'limit-' + cat.toLowerCase();
      input.min = '1';
      input.step = '1';
      input.placeholder = 'e.g. 500000';
      var stored = Limit_Manager.getLimitFor(cat);
      if (stored !== null) input.value = stored;

      container.appendChild(label);
      container.appendChild(input);
    });
  }

  // ── Category mutations ────────────────────────────────────────────────────

  function addCategory(name) {
    var errorEl = document.getElementById('category-error');
    var trimmed = name.trim();
    if (!trimmed) {
      if (errorEl) errorEl.textContent = 'Category name cannot be empty.';
      return;
    }
    if (categories.some(function (c) { return c.toLowerCase() === trimmed.toLowerCase(); })) {
      if (errorEl) errorEl.textContent = 'Category already exists.';
      return;
    }
    if (errorEl) errorEl.textContent = '';
    categories.push(trimmed);
    saveCategories();
    renderCategorySelect();
    renderCategoryManager();
    renderLimitInputs();
  }

  function deleteCategory(cat) {
    var used = transactions.some(function (t) { return t.category === cat; });
    if (used) return; // button already disabled, but guard remains
    categories = categories.filter(function (c) { return c !== cat; });
    Limit_Manager.removeLimitFor(cat);
    saveCategories();
    renderCategorySelect();
    renderCategoryManager();
    renderLimitInputs();
    renderTransactionList();
  }

  // ── Render: Transactions ──────────────────────────────────────────────────

  function renderTransactionList() {
    var list = document.getElementById('transaction-list');
    list.innerHTML = '';
    var monthTx = getMonthTransactions();
    if (monthTx.length === 0) {
      var empty = document.createElement('li');
      empty.className = 'empty-state';
      empty.textContent = 'No transactions this month.';
      list.appendChild(empty);
      return;
    }
    var runningTotals = {};
    monthTx.forEach(function (t) {
      runningTotals[t.category] = (runningTotals[t.category] || 0) + t.amount;
      var limit = Limit_Manager.getLimitFor(t.category);
      var isOver = limit !== null && runningTotals[t.category] > limit;

      var li = document.createElement('li');
      if (isOver) li.classList.add('over-limit');

      var color = getCategoryColor(t.category);
      li.innerHTML =
        '<span class="transaction-info">' +
          '<span class="transaction-name">' + escapeHtml(t.name) + '</span>' +
          '<span class="transaction-meta">' +
            '<span class="category-badge" style="background:' + color + '">' + escapeHtml(t.category) + '</span>' +
            (t.date ? '<span class="transaction-date">' + escapeHtml(formatDate(t.date)) + '</span>' : '') +
          '</span>' +
        '</span>' +
        '<span class="transaction-amount">Rp ' + t.amount.toLocaleString('en-US') + '</span>' +
        '<button data-id="' + t.id + '" aria-label="Delete ' + escapeHtml(t.name) + '">Delete</button>';
      list.appendChild(li);
    });
  }

  function renderBalance() {
    var display = document.getElementById('balance-display');
    display.textContent = 'Total ' + formatMonth(activeMonth) + ': Rp ' + computeBalance().toLocaleString('en-US');
  }

  function renderChart() {
    var totals = computeCategoryTotals();
    var labels = Object.keys(totals);
    var data = Object.values(totals);
    var colors = labels.map(function (l) { return getCategoryColor(l); });

    if (chartInstance) {
      chartInstance.data.labels = labels;
      chartInstance.data.datasets[0].data = data;
      chartInstance.data.datasets[0].backgroundColor = colors;
      chartInstance.update();
    } else {
      var canvas = document.getElementById('spending-chart');
      chartInstance = new Chart(canvas, {
        type: 'pie',
        data: {
          labels: labels,
          datasets: [{ data: data, backgroundColor: colors }],
        },
        options: {
          responsive: true,
          plugins: { legend: { position: 'bottom' } },
        },
      });
    }
  }

  function renderAll() {
    renderTransactionList();
    renderBalance();
    renderChart();
  }

  // ── Theme ─────────────────────────────────────────────────────────────────

  const THEME_STORAGE_KEY = 'expense-visualizer-theme';

  const Theme_Manager = {
    loadTheme: function () {
      try {
        var stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'light' || stored === 'dark') return stored;
        if (stored !== null) {
          try { localStorage.setItem(THEME_STORAGE_KEY, 'light'); } catch (e) { /* ignore */ }
          return 'light';
        }
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
        return 'light';
      } catch (e) { return 'light'; }
    },

    saveTheme: function (theme) {
      try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch (e) { /* ignore */ }
    },

    applyTheme: function (theme) {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      var btn = document.getElementById('theme-toggle');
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

    toggleTheme: function () {
      var isDark = document.documentElement.classList.contains('dark');
      var newTheme = isDark ? 'light' : 'dark';
      Theme_Manager.applyTheme(newTheme);
      Theme_Manager.saveTheme(newTheme);
    },
  };

  // ── Spending Limit ────────────────────────────────────────────────────────

  const Limit_Manager = {
    STORAGE_KEY: 'expense-visualizer-spending-limits',
    _limits: {},

    getLimits: function () { return Limit_Manager._limits; },

    getLimitFor: function (category) {
      var v = Limit_Manager._limits[category];
      return (v !== undefined && v !== null) ? v : null;
    },

    setLimitsFromInputs: function () {
      var errorEl = document.getElementById('limit-error');
      var newLimits = {};
      var valid = true;
      categories.forEach(function (cat) {
        var input = document.getElementById('limit-' + cat.toLowerCase());
        if (!input) return;
        var val = input.value.trim();
        if (val === '') { newLimits[cat] = null; return; }
        var num = Number(val);
        if (!isFinite(num) || num <= 0) {
        if (errorEl) errorEl.textContent = 'Please enter a positive number for the ' + cat + ' limit.';
          valid = false;
        } else {
          newLimits[cat] = num;
        }
      });
      if (!valid) return;
      if (errorEl) errorEl.textContent = '';
      Limit_Manager._limits = newLimits;
      try {
        localStorage.setItem(Limit_Manager.STORAGE_KEY, JSON.stringify(newLimits));
      } catch (e) {
        console.warn('expense-visualizer: failed to persist spending limits.', e);
      }
      renderTransactionList();
    },

    removeLimitFor: function (category) {
      delete Limit_Manager._limits[category];
      try {
        localStorage.setItem(Limit_Manager.STORAGE_KEY, JSON.stringify(Limit_Manager._limits));
      } catch (e) { /* ignore */ }
    },

    loadLimits: function () {
      try {
        var raw = localStorage.getItem(Limit_Manager.STORAGE_KEY);
        if (!raw) return;
        var parsed = JSON.parse(raw);
        Limit_Manager._limits = {};
        Object.keys(parsed).forEach(function (cat) {
          var v = parsed[cat];
          if (v !== null && isFinite(v) && v > 0) Limit_Manager._limits[cat] = v;
        });
      } catch (e) {
        console.warn('expense-visualizer: failed to load spending limits.', e);
      }
    },
  };

  // ── Utilities ─────────────────────────────────────────────────────────────

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Format date string "YYYY-MM-DD" → "DD MMM YYYY" (e.g. "05 Jan 2025")
  function formatDate(dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    var months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var d = parseInt(parts[2], 10);
    var m = parseInt(parts[1], 10) - 1;
    var y = parts[0];
    return d + ' ' + (months[m] || parts[1]) + ' ' + y;
  }

  // Returns today's date as "YYYY-MM-DD"
  function todayString() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  // Returns "YYYY-MM" for today
  function thisMonthString() {
    var now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  }

  // Format "YYYY-MM" → "January 2025"
  var MONTH_NAMES = ['January','February','March','April','May','June',
                     'July','August','September','October','November','December'];
  function formatMonth(ym) {
    var parts = ym.split('-');
    return MONTH_NAMES[parseInt(parts[1], 10) - 1] + ' ' + parts[0];
  }

  // Navigate active month by delta (-1 or +1)
  function shiftMonth(delta) {
    var parts = activeMonth.split('-');
    var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1 + delta, 1);
    activeMonth = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    renderAll();
    renderMonthNav();
  }

  function renderMonthNav() {
    var label = document.getElementById('month-label');
    if (label) label.textContent = formatMonth(activeMonth);
  }

  // Returns transactions filtered to activeMonth
  function getMonthTransactions() {
    return transactions.filter(function (t) {
      return t.date && t.date.slice(0, 7) === activeMonth;
    });
  }

  // ── Validation & Form ─────────────────────────────────────────────────────

  function validateForm(name, amount, category) {
    var errors = [];
    if (!name || name.trim() === '') errors.push('Item name is required.');
    var parsed = parseFloat(amount);
    if (amount === '' || isNaN(parsed) || parsed <= 0) errors.push('Amount must be a positive number.');
    if (!category || category === '') errors.push('Please select a category.');
    return errors;
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    var name = document.getElementById('item-name').value;
    var amount = document.getElementById('amount').value;
    var category = document.getElementById('category').value;
    var dateInput = document.getElementById('date');
    var date = (dateInput && dateInput.value) ? dateInput.value : todayString();
    var errorsEl = document.getElementById('form-errors');
    var errors = validateForm(name, amount, category);
    if (errors.length > 0) {
      errorsEl.innerHTML = errors.map(function (e) { return '<p>' + e + '</p>'; }).join('');
      return;
    }
    errorsEl.innerHTML = '';
    addTransaction(name.trim(), parseFloat(amount), category, date);
    event.target.reset();
    // Reset date to today after submit
    if (dateInput) dateInput.value = todayString();
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function init() {
    Theme_Manager.applyTheme(Theme_Manager.loadTheme());
    document.getElementById('theme-toggle').addEventListener('click', function () {
      Theme_Manager.toggleTheme();
    });

    loadCategories();
    transactions = loadTransactions();
    Limit_Manager.loadLimits();

    // Set active month to current month
    activeMonth = thisMonthString();
    renderMonthNav();

    // Set default date to today
    var dateInput = document.getElementById('date');
    if (dateInput) dateInput.value = todayString();

    renderCategorySelect();
    renderCategoryManager();
    renderLimitInputs();

    document.getElementById('transaction-form').addEventListener('submit', handleFormSubmit);

    document.getElementById('transaction-list').addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-id]');
      if (btn) deleteTransaction(btn.dataset.id);
    });

    document.getElementById('add-category-btn').addEventListener('click', function () {
      var input = document.getElementById('new-category-name');
      addCategory(input.value);
      input.value = '';
    });

    document.getElementById('new-category-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCategory(this.value);
        this.value = '';
      }
    });

    document.getElementById('set-limit-btn').addEventListener('click', function () {
      Limit_Manager.setLimitsFromInputs();
    });

    document.getElementById('prev-month').addEventListener('click', function () { shiftMonth(-1); });
    document.getElementById('next-month').addEventListener('click', function () { shiftMonth(1); });

    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);

  if (typeof window !== 'undefined') {
    window._expenseApp = {
      Theme_Manager, Limit_Manager,
      loadTransactions, saveTransactions,
      addTransaction, deleteTransaction,
      computeBalance, computeCategoryTotals,
      renderAll, escapeHtml,
      get transactions() { return transactions; },
      set transactions(v) { transactions = v; },
      get categories() { return categories; },
    };
  }
})();
