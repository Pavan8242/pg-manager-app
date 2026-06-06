/* ============================================================
   expenses.js - School Expense and Income Management
   ============================================================ */

const Expenses = (() => {

  const RUPEE = '\u20B9';
  const CATEGORIES = ['Salary', 'Rent', 'Utilities', 'Transport', 'Stationery', 'Maintenance', 'Exam', 'Library', 'Uniform', 'Donation', 'Other Income', 'Miscellaneous'];
  const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card'];

  function render() {
    _populateFilters();
    _renderStats();
    _renderList();
  }

  function _populateFilters() {
    const category = document.getElementById('expenseCategory');
    const filter = document.getElementById('expenseCategoryFilter');
    if (category) category.innerHTML = CATEGORIES.map(item => `<option value="${item}">${item}</option>`).join('');
    if (filter) filter.innerHTML = '<option value="">All Categories</option>' + CATEGORIES.map(item => `<option value="${item}">${item}</option>`).join('');
    const mode = document.getElementById('expensePaymentMode');
    if (mode) mode.innerHTML = PAYMENT_MODES.map(item => `<option value="${item}">${item}</option>`).join('');
    const month = document.getElementById('expenseMonth');
    if (month && !month.value) month.value = DB.thisMonth();
  }

  function _currentRows() {
    const month = document.getElementById('expenseMonth')?.value || DB.thisMonth();
    const category = document.getElementById('expenseCategoryFilter')?.value || '';
    return DB.getExpenses().filter(item =>
      (!month || item.date.startsWith(month)) &&
      (!category || item.category === category)
    ).sort((a, b) => b.date.localeCompare(a.date));
  }

  function _renderStats() {
    const rows = _currentRows().filter(item => item.type !== 'budget');
    const income = rows.filter(item => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const expense = rows.filter(item => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const balance = income - expense;
    document.getElementById('expenseStatIncome').textContent = RUPEE + income.toLocaleString('en-IN');
    document.getElementById('expenseStatExpense').textContent = RUPEE + expense.toLocaleString('en-IN');
    document.getElementById('expenseStatBalance').textContent = RUPEE + balance.toLocaleString('en-IN');
  }

  function _renderList() {
    const rows = _currentRows().filter(item => item.type !== 'budget');
    const el = document.getElementById('expenseList');
    _renderBudgetCards(rows);
    if (!rows.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg><div class="empty-title">No entries this month</div><div class="empty-sub">Add expenses, income, budgets and receipts</div></div>`;
      return;
    }

    el.innerHTML = rows.map(item => `
      <div class="card fade-in">
        <div class="flex-between mb-8">
          <div>
            <div class="font-bold">${item.title}</div>
            <div class="text-sm text-muted">${item.category} - ${DB.fmtDate(item.date)} - ${item.paymentMode}</div>
          </div>
          <span class="badge ${item.type === 'income' ? 'badge-green' : 'badge-red'}">${item.type === 'income' ? '+' : '-'}${RUPEE}${Number(item.amount).toLocaleString('en-IN')}</span>
        </div>
        ${item.vendor ? `<div class="text-sm text-muted mb-8">Party: ${item.vendor}</div>` : ''}
        ${item.note ? `<div class="text-sm text-muted mb-8">${item.note}</div>` : ''}
        <div class="flex-between">
          <span class="text-xs text-muted">${item.receiptNo ? 'Receipt: ' + item.receiptNo : ''}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-ghost btn-xs" onclick="Expenses.edit('${item.id}')">Edit</button>
            <button class="btn btn-danger btn-xs" onclick="Expenses.remove('${item.id}')">Delete</button>
          </div>
        </div>
      </div>`).join('');
  }

  function _renderBudgetCards(rows) {
    const el = document.getElementById('expenseBudgetList');
    const budgets = DB.getExpenses().filter(item => item.type === 'budget');
    if (!budgets.length) {
      el.innerHTML = '<div class="text-sm text-muted" style="margin-bottom:12px;">Set category budgets to track monthly spending limits.</div>';
      return;
    }
    el.innerHTML = budgets.map(budget => {
      const spent = rows.filter(item => item.type === 'expense' && item.category === budget.category)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);
      const limit = Number(budget.amount || 0);
      const pct = limit > 0 ? Math.min(100, Math.round(spent / limit * 100)) : 0;
      return `<div class="card card-flat" style="margin-bottom:8px;">
        <div class="flex-between mb-8">
          <div class="font-bold text-sm">${budget.category}</div>
          <div class="text-sm text-muted">${RUPEE}${spent.toLocaleString('en-IN')} / ${RUPEE}${limit.toLocaleString('en-IN')}</div>
        </div>
        <div class="progress-track"><div class="progress-fill ${spent > limit ? 'red' : 'green'}" style="width:${pct}%"></div></div>
      </div>`;
    }).join('');
  }

  function openAdd(type = 'expense') {
    _clearForm();
    document.getElementById('expenseType').value = type;
    document.getElementById('expenseSheetTitle').textContent = type === 'income' ? 'Add Income' : type === 'budget' ? 'Set Budget' : 'Add Expense';
    _syncTypeFields();
    App.openSheet('expenseSheet');
  }

  function edit(id) {
    const item = DB.getExpenseById(id);
    if (!item) return;
    _clearForm();
    document.getElementById('expenseSheetTitle').textContent = 'Edit Entry';
    document.getElementById('expenseEditId').value = item.id;
    document.getElementById('expenseType').value = item.type;
    document.getElementById('expenseTitle').value = item.title || '';
    document.getElementById('expenseCategory').value = item.category || 'Miscellaneous';
    document.getElementById('expenseAmount').value = item.amount || '';
    document.getElementById('expenseDate').value = item.date || DB.today();
    document.getElementById('expensePaymentMode').value = item.paymentMode || 'Cash';
    document.getElementById('expenseVendor').value = item.vendor || '';
    document.getElementById('expenseReceiptNo').value = item.receiptNo || '';
    document.getElementById('expenseNote').value = item.note || '';
    _syncTypeFields();
    App.openSheet('expenseSheet');
  }

  function save() {
    const editId = document.getElementById('expenseEditId').value;
    const type = document.getElementById('expenseType').value;
    const title = document.getElementById('expenseTitle').value.trim();
    const category = document.getElementById('expenseCategory').value;
    const amount = Number(document.getElementById('expenseAmount').value);
    const date = document.getElementById('expenseDate').value;
    const paymentMode = document.getElementById('expensePaymentMode').value;
    const vendor = document.getElementById('expenseVendor').value.trim();
    const receiptNo = document.getElementById('expenseReceiptNo').value.trim();
    const note = document.getElementById('expenseNote').value.trim();

    if (!title) { App.toast(type === 'budget' ? 'Enter budget name' : 'Enter title'); return; }
    if (!Number.isFinite(amount) || amount <= 0) { App.toast('Enter valid amount'); return; }
    if (!date) { App.toast('Select date'); return; }

    const data = { type, title, category, amount, date, paymentMode, vendor, receiptNo, note };
    if (editId) {
      DB.updateExpense(editId, data);
      App.toast('Entry updated');
    } else {
      DB.addExpense(data);
      App.toast(type === 'budget' ? 'Budget saved' : 'Entry saved');
    }
    App.closeSheet('expenseSheet');
    render();
  }

  function remove(id) {
    if (!confirm('Delete this entry?')) return;
    DB.deleteExpense(id);
    App.toast('Entry deleted');
    render();
  }

  function onFilterChange() {
    _renderStats();
    _renderList();
  }

  function syncTypeFields() {
    _syncTypeFields();
  }

  function _syncTypeFields() {
    const type = document.getElementById('expenseType').value;
    const isBudget = type === 'budget';
    document.querySelectorAll('.expense-not-budget').forEach(el => {
      el.style.display = isBudget ? 'none' : '';
    });
    document.getElementById('expenseAmountLabel').textContent = isBudget ? 'Monthly Limit (' + RUPEE + ')' : 'Amount (' + RUPEE + ')';
  }

  function _clearForm() {
    ['expenseEditId','expenseTitle','expenseAmount','expenseVendor','expenseReceiptNo','expenseNote'].forEach(id => {
      document.getElementById(id).value = '';
    });
    _populateFilters();
    document.getElementById('expenseType').value = 'expense';
    document.getElementById('expenseCategory').value = 'Miscellaneous';
    document.getElementById('expenseDate').value = DB.today();
    document.getElementById('expensePaymentMode').value = 'Cash';
  }

  return { render, openAdd, edit, save, remove, onFilterChange, syncTypeFields };

})();
