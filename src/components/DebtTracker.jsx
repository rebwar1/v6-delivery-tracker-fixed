import React, { useState } from 'react'
import { Trash2, Plus } from 'lucide-react'
import Sheet from './Sheet'
import { todayISO, formatDateLong } from '../utils/dateHelpers'
import { formatCurrency, totalRepaid, debtRemaining } from '../utils/calculations'

const EMPTY_DEBT_FORM = {
  name: '',
  amountBorrowed: '',
  dateBorrowed: todayISO(),
  note: ''
}

export default function DebtTracker({ debts, addDebt, deleteDebt, addRepayment, deleteRepayment }) {
  const [form, setForm] = useState(EMPTY_DEBT_FORM)
  const [showForm, setShowForm] = useState(debts.length === 0)
  const [repaySheet, setRepaySheet] = useState(null) // debt id or null
  const [repayAmount, setRepayAmount] = useState('')
  const [repayDate, setRepayDate] = useState(todayISO())
  const [historySheet, setHistorySheet] = useState(null) // debt id or null

  function handleAddDebt(e) {
    e.preventDefault()
    const amount = Number(form.amountBorrowed)
    if (!form.name.trim() || !amount || amount <= 0) return
    addDebt({
      name: form.name.trim(),
      amountBorrowed: amount,
      dateBorrowed: form.dateBorrowed,
      note: form.note.trim(),
      repayments: []
    })
    setForm(EMPTY_DEBT_FORM)
    setShowForm(false)
  }

  function openRepaySheet(debtId) {
    setRepaySheet(debtId)
    setRepayAmount('')
    setRepayDate(todayISO())
  }

  function handleAddRepayment(e) {
    e.preventDefault()
    const amount = Number(repayAmount)
    if (!amount || amount <= 0) return
    addRepayment(repaySheet, { date: repayDate, amount })
    setRepaySheet(null)
  }

  const totalRemaining = debts.reduce((sum, d) => sum + debtRemaining(d), 0)
  const debtForHistory = debts.find((d) => d.id === historySheet)

  return (
    <div className="screen">
      <div className="balance-card">
        <div className="balance-card__label">Total owed</div>
        <div className={`balance-card__value${totalRemaining > 0 ? ' is-negative' : ''}`}>
          {formatCurrency(totalRemaining)}
        </div>
      </div>

      <div className="section-title">Debts &amp; loans</div>

      {debts.length === 0 && !showForm && (
        <div className="empty-state">
          <div className="empty-state__title">No debts logged</div>
          <div className="empty-state__body">Add a loan or amount you owe to track it down to zero.</div>
        </div>
      )}

      {debts.length > 0 && (
        <div className="history-group">
          {debts.map((debt) => {
            const remaining = debtRemaining(debt)
            const repaid = totalRepaid(debt)
            const total = Number(debt.amountBorrowed) || 0
            const repaidPct = total > 0 ? Math.min(100, (repaid / total) * 100) : 0
            return (
              <div className="slip" key={debt.id}>
                <div className="slip__row">
                  <div className="slip__main">
                    <div className="slip__title">{debt.name}</div>
                    <div className="slip__meta">
                      Borrowed {formatCurrency(total)} on {formatDateLong(debt.dateBorrowed)}
                      {debt.note ? ` · ${debt.note}` : ''}
                    </div>
                  </div>
                  <div className={`slip__amount${remaining > 0 ? ' is-negative' : ' is-positive'}`}>
                    {remaining > 0 ? formatCurrency(remaining) : 'Paid off'}
                  </div>
                </div>

                <div className="balance-strip" style={{ marginTop: 10 }}>
                  <div
                    className="balance-strip__segment balance-strip__segment--income"
                    style={{ width: `${repaidPct}%` }}
                  />
                </div>

                <div className="slip__actions">
                  <button type="button" className="btn btn--primary btn--small" onClick={() => openRepaySheet(debt.id)}>
                    <Plus size={14} />
                    Add repayment
                  </button>
                  <button
                    type="button"
                    className="btn btn--secondary btn--small"
                    onClick={() => setHistorySheet(debt.id)}
                  >
                    Repayments ({(debt.repayments || []).length})
                  </button>
                  <button type="button" className="btn btn--danger btn--small" onClick={() => deleteDebt(debt.id)}>
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showForm ? (
        <>
          <div className="section-title">New debt</div>
          <form className="form card" onSubmit={handleAddDebt}>
            <div className="field">
              <label className="field__label" htmlFor="debt-name">
                Person or company
              </label>
              <input
                id="debt-name"
                type="text"
                placeholder="e.g. Mom, Acme Auto Loans"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="field field--amount">
              <label className="field__label" htmlFor="debt-amount">
                Amount borrowed
              </label>
              <input
                id="debt-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.amountBorrowed}
                onChange={(e) => setForm((f) => ({ ...f, amountBorrowed: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="debt-date">
                Date borrowed
              </label>
              <input
                id="debt-date"
                type="date"
                value={form.dateBorrowed}
                max={todayISO()}
                onChange={(e) => setForm((f) => ({ ...f, dateBorrowed: e.target.value }))}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor="debt-note">
                Note (optional)
              </label>
              <input
                id="debt-note"
                type="text"
                placeholder="e.g. car repair loan"
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>

            <div className="sheet__row">
              {debts.length > 0 && (
                <button type="button" className="btn btn--secondary" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
              )}
              <button type="submit" className="btn btn--primary">
                Save debt
              </button>
            </div>
          </form>
        </>
      ) : (
        <button type="button" className="btn btn--secondary btn--block" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add debt or loan
        </button>
      )}

      {repaySheet && (
        <Sheet title="Add repayment" onClose={() => setRepaySheet(null)}>
          <form className="form" onSubmit={handleAddRepayment}>
            <div className="field field--amount">
              <label className="field__label" htmlFor="repay-amount">
                Amount
              </label>
              <input
                id="repay-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
                autoFocus
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="repay-date">
                Date
              </label>
              <input
                id="repay-date"
                type="date"
                value={repayDate}
                max={todayISO()}
                onChange={(e) => setRepayDate(e.target.value)}
              />
            </div>
            <div className="sheet__row">
              <button type="button" className="btn btn--secondary" onClick={() => setRepaySheet(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                Save repayment
              </button>
            </div>
          </form>
        </Sheet>
      )}

      {debtForHistory && (
        <Sheet title={`Repayments — ${debtForHistory.name}`} onClose={() => setHistorySheet(null)}>
          {(debtForHistory.repayments || []).length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__body">No repayments logged yet.</div>
            </div>
          ) : (
            <div className="history-group">
              {[...debtForHistory.repayments]
                .sort((a, b) => (a.date < b.date ? 1 : -1))
                .map((r) => (
                  <div className="slip" key={r.id}>
                    <div className="slip__row">
                      <div className="slip__main">
                        <div className="slip__title">{formatDateLong(r.date)}</div>
                      </div>
                      <div className="slip__amount is-positive">{formatCurrency(r.amount)}</div>
                    </div>
                    <div className="slip__actions">
                      <button
                        type="button"
                        className="btn btn--danger btn--small"
                        onClick={() => deleteRepayment(debtForHistory.id, r.id)}
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
          <button type="button" className="btn btn--secondary btn--block" onClick={() => setHistorySheet(null)}>
            Close
          </button>
        </Sheet>
      )}
    </div>
  )
}
