import React, { useState } from 'react'
import { Trash2, Sparkles, Image as ImageIcon } from 'lucide-react'
import { EXPENSE_CATEGORIES } from '../models/models'
import { todayISO, formatDateLong } from '../utils/dateHelpers'
import { formatCurrency } from '../utils/calculations'
import ReceiptScanner from './ReceiptScanner'

const EMPTY_FORM = {
  id: null,
  date: todayISO(),
  category: 'fuel',
  amount: '',
  affectsEarnings: true,
  note: '',
  receiptUrl: null
}

export default function ExpenseForm({ expenses, addExpense, updateExpense, deleteExpense }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [filledFromScan, setFilledFromScan] = useState(false)

  function handleScanResult(result) {
    setForm((f) => ({
      ...f,
      date: result.date || f.date,
      category: result.category || f.category,
      amount: result.amount != null ? String(result.amount) : f.amount,
      note: result.note || f.note,
      receiptUrl: result.receiptUrl || f.receiptUrl
    }))
    setFilledFromScan(true)
  }


  function handleSubmit(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    if (!amount || amount <= 0) return

    const payload = {
      date: form.date,
      category: form.category,
      amount,
      affectsEarnings: form.affectsEarnings,
      note: form.note.trim(),
      receiptUrl: form.receiptUrl || null
    }

    if (form.id) {
      updateExpense(form.id, payload)
    } else {
      addExpense(payload)
    }
    setForm(EMPTY_FORM)
    setFilledFromScan(false)
  }

  function startEdit(expense) {
    setFilledFromScan(false)
    setForm({
      id: expense.id,
      date: expense.date,
      category: expense.category,
      amount: String(expense.amount),
      affectsEarnings: expense.affectsEarnings !== false,
      note: expense.note || '',
      receiptUrl: expense.receiptUrl || null
    })
  }

  const recentExpenses = [...expenses].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 10)
  const categoryLabel = (id) => EXPENSE_CATEGORIES.find((c) => c.id === id)?.label || id

  return (
    <div className="screen">
      <div className="section-title">{form.id ? 'Edit expense' : 'Add expense'}</div>
      <form className="form card" onSubmit={handleSubmit}>
        <ReceiptScanner onResult={handleScanResult} />

        {filledFromScan && (
          <div className="badge-row" style={{ marginTop: -4 }}>
            <div className="badge badge--positive">
              <Sparkles size={12} />
              Filled from receipt — check the details below
            </div>
            {form.receiptUrl && (
              <a href={form.receiptUrl} target="_blank" rel="noreferrer" className="badge badge--neutral">
                <ImageIcon size={12} />
                Photo saved
              </a>
            )}
          </div>
        )}

        <div className="scan-divider">or enter manually</div>

        <div className="field">
          <label className="field__label" htmlFor="expense-date">
            Date
          </label>
          <input
            id="expense-date"
            type="date"
            value={form.date}
            max={todayISO()}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>

        <div className="field">
          <span className="field__label">Category</span>
          <div className="chip-grid">
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip${form.category === cat.id ? ' is-active' : ''}`}
                onClick={() => setForm((f) => ({ ...f, category: cat.id }))}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="field field--amount">
          <label className="field__label" htmlFor="expense-amount">
            Amount (£)
          </label>
          <input
            id="expense-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            required
          />
        </div>

        <div className="field">
          <span className="field__label">Affects earnings?</span>
          <div className="toggle-group">
            <button
              type="button"
              className={`toggle-group__item${form.affectsEarnings ? ' is-active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, affectsEarnings: true }))}
            >
              Yes
            </button>
            <button
              type="button"
              className={`toggle-group__item${!form.affectsEarnings ? ' is-active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, affectsEarnings: false }))}
            >
              No
            </button>
          </div>
          <p className="field-hint">
            {form.affectsEarnings
              ? 'This is subtracted from your income in profit calculations.'
              : "This is tracked separately and won't reduce your profit — unless you turn on \"full profit\" in reports."}
          </p>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="expense-note">
            Note (optional)
          </label>
          <input
            id="expense-note"
            type="text"
            placeholder="e.g. oil change at QuickLube"
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          />
        </div>

        <div className="sheet__row" style={{ display: 'flex', gap: 10 }}>
          {form.id && (
            <button
              type="button"
              className="btn btn--secondary"
              style={{ flex: 1 }}
              onClick={() => setForm(EMPTY_FORM)}
            >
              Cancel
            </button>
          )}
          <button type="submit" className="btn btn--primary" style={{ flex: 1 }}>
            {form.id ? 'Update expense' : 'Save expense'}
          </button>
        </div>
      </form>

      <div className="section-title">Recent expenses</div>
      {recentExpenses.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__title">No expenses yet</div>
          <div className="empty-state__body">Track fuel, repairs, food, and other costs above.</div>
        </div>
      ) : (
        <div className="history-group">
          {recentExpenses.map((expense) => (
            <div className="slip" key={expense.id}>
              <div className="slip__row">
                <div className="slip__main">
                  <div className="slip__title">{categoryLabel(expense.category)}</div>
                  <div className="slip__meta">
                    {formatDateLong(expense.date)}
                    {expense.note ? ` · ${expense.note}` : ''}
                  </div>
                </div>
                <div className="slip__amount is-negative">-{formatCurrency(expense.amount)}</div>
              </div>
              <div className="badge-row">
                {expense.affectsEarnings !== false ? (
                  <span className="badge badge--negative">Affects earnings</span>
                ) : (
                  <span className="badge badge--neutral">Non-profit expense</span>
                )}
                {expense.receiptUrl && (
                  <a href={expense.receiptUrl} target="_blank" rel="noreferrer" className="badge badge--neutral">
                    <ImageIcon size={12} />
                    Receipt photo
                  </a>
                )}
              </div>
              <div className="slip__actions">
                <button type="button" className="btn btn--secondary btn--small" onClick={() => startEdit(expense)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--small"
                  onClick={() => deleteExpense(expense.id)}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
