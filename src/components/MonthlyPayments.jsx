import React, { useState } from 'react'
import { Trash2, Plus, Check, X } from 'lucide-react'
import { MONTHLY_PAYMENT_TYPES } from '../models/models'
import { currentMonthKey, formatMonthLabel } from '../utils/dateHelpers'
import { formatCurrency, sumAmounts } from '../utils/calculations'

const EMPTY_FORM = {
  id: null,
  name: '',
  type: 'rent',
  amount: '',
  dueDay: '1',
  affectsProfit: true
}

export default function MonthlyPayments({
  monthlyPayments,
  addMonthlyPayment,
  updateMonthlyPayment,
  deleteMonthlyPayment,
  togglePaidPeriod
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [showForm, setShowForm] = useState(monthlyPayments.length === 0)

  const periodKey = currentMonthKey()
  const periodLabel = formatMonthLabel(new Date())

  function handleSubmit(e) {
    e.preventDefault()
    const amount = Number(form.amount)
    const dueDay = Math.min(31, Math.max(1, Number(form.dueDay) || 1))
    if (!form.name.trim() || !amount || amount <= 0) return

    const payload = {
      name: form.name.trim(),
      type: form.type,
      amount,
      dueDay,
      affectsProfit: form.affectsProfit
    }

    if (form.id) {
      updateMonthlyPayment(form.id, payload)
    } else {
      addMonthlyPayment(payload)
    }
    setForm(EMPTY_FORM)
    setShowForm(false)
  }

  function startEdit(payment) {
    setForm({
      id: payment.id,
      name: payment.name,
      type: payment.type,
      amount: String(payment.amount),
      dueDay: String(payment.dueDay || 1),
      affectsProfit: payment.affectsProfit !== false
    })
    setShowForm(true)
  }

  const typeLabel = (id) => MONTHLY_PAYMENT_TYPES.find((t) => t.id === id)?.label || id

  const totalMonthly = sumAmounts(monthlyPayments)
  const affectingMonthly = sumAmounts(monthlyPayments.filter((p) => p.affectsProfit !== false))

  return (
    <div className="screen">
      <div className="balance-card">
        <div className="balance-card__label">Monthly fixed payments</div>
        <div className="balance-card__value">{formatCurrency(totalMonthly)}</div>
        <p className="field-hint">
          {formatCurrency(affectingMonthly)} of this counts toward your "full profit" each month.
        </p>
      </div>

      <div className="section-title">{periodLabel}</div>

      {monthlyPayments.length === 0 && !showForm && (
        <div className="empty-state">
          <div className="empty-state__title">No recurring payments yet</div>
          <div className="empty-state__body">
            Add rent, car insurance, road tax, or loan repayments — they'll repeat every month
            automatically.
          </div>
        </div>
      )}

      {monthlyPayments.length > 0 && (
        <div className="history-group">
          {monthlyPayments.map((payment) => {
            const isPaid = (payment.paidPeriods || []).includes(periodKey)
            return (
              <div className="slip" key={payment.id}>
                <div className="slip__row">
                  <div className="slip__main">
                    <div className="slip__title">{payment.name}</div>
                    <div className="slip__meta">
                      {typeLabel(payment.type)} · due on day {payment.dueDay} of the month
                    </div>
                  </div>
                  <div className="slip__amount is-negative">-{formatCurrency(payment.amount)}</div>
                </div>

                <div className="badge-row">
                  {payment.affectsProfit !== false ? (
                    <span className="badge badge--negative">Counts toward profit</span>
                  ) : (
                    <span className="badge badge--neutral">Not counted in profit</span>
                  )}
                  {isPaid ? (
                    <span className="badge badge--positive">Paid this month</span>
                  ) : (
                    <span className="badge badge--neutral">Unpaid this month</span>
                  )}
                </div>

                <div className="slip__actions">
                  <button
                    type="button"
                    className={`btn btn--small ${isPaid ? 'btn--secondary' : 'btn--primary'}`}
                    onClick={() => togglePaidPeriod(payment.id, periodKey)}
                  >
                    {isPaid ? (
                      <>
                        <X size={14} />
                        Mark unpaid
                      </>
                    ) : (
                      <>
                        <Check size={14} />
                        Mark paid
                      </>
                    )}
                  </button>
                  <button type="button" className="btn btn--secondary btn--small" onClick={() => startEdit(payment)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--small"
                    onClick={() => deleteMonthlyPayment(payment.id)}
                  >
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
          <div className="section-title">{form.id ? 'Edit recurring payment' : 'New recurring payment'}</div>
          <form className="form card" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field__label" htmlFor="payment-name">
                Name
              </label>
              <input
                id="payment-name"
                type="text"
                placeholder="e.g. Flat rent, Admiral car insurance"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <span className="field__label">Type</span>
              <div className="chip-grid">
                {MONTHLY_PAYMENT_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`chip${form.type === t.id ? ' is-active' : ''}`}
                    onClick={() => setForm((f) => ({ ...f, type: t.id }))}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="field field--amount">
              <label className="field__label" htmlFor="payment-amount">
                Amount per month (£)
              </label>
              <input
                id="payment-amount"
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
              <label className="field__label" htmlFor="payment-due-day">
                Due day of month
              </label>
              <input
                id="payment-due-day"
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={form.dueDay}
                onChange={(e) => setForm((f) => ({ ...f, dueDay: e.target.value }))}
              />
            </div>

            <div className="field">
              <span className="field__label">Affects profit?</span>
              <div className="toggle-group">
                <button
                  type="button"
                  className={`toggle-group__item${form.affectsProfit ? ' is-active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, affectsProfit: true }))}
                >
                  Yes
                </button>
                <button
                  type="button"
                  className={`toggle-group__item${!form.affectsProfit ? ' is-active' : ''}`}
                  onClick={() => setForm((f) => ({ ...f, affectsProfit: false }))}
                >
                  No
                </button>
              </div>
              <p className="field-hint">
                When on, this amount is subtracted every month (or x12 for yearly reports) in your
                "full profit" figure.
              </p>
            </div>

            <div className="sheet__row">
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setForm(EMPTY_FORM)
                  setShowForm(false)
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn--primary">
                {form.id ? 'Update payment' : 'Save payment'}
              </button>
            </div>
          </form>
        </>
      ) : (
        <button type="button" className="btn btn--secondary btn--block" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add recurring payment
        </button>
      )}
    </div>
  )
}
