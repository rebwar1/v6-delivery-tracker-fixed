import React, { useEffect, useMemo, useState } from 'react'
import { Trash2, Pencil, Printer, Image as ImageIcon } from 'lucide-react'
import Sheet from './Sheet'
import { EXPENSE_CATEGORIES } from '../models/models'
import {
  formatDateLong,
  formatPeriodLabel,
  getWeekKey,
  getMonthKey,
  getYearKey,
  todayISO
} from '../utils/dateHelpers'
import { formatCurrency, formatHours, buildSummary } from '../utils/calculations'

const DAILY_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'work', label: 'Work' },
  { id: 'expenses', label: 'Expenses' }
]

const VIEW_MODES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' }
]

const PERIOD_KEY_FN = {
  weekly: getWeekKey,
  monthly: getMonthKey,
  yearly: getYearKey
}

const PERIOD_LABEL_TYPE = {
  weekly: 'week',
  monthly: 'month',
  yearly: 'year'
}

const SUMMARY_RANGE_TYPE = {
  weekly: 'week',
  monthly: 'month',
  yearly: 'year'
}

export default function HistoryView({
  dayEntries,
  expenses,
  monthlyPayments,
  upsertDayEntry,
  deleteDayEntry,
  updateExpense,
  deleteExpense
}) {
  const [viewMode, setViewMode] = useState('daily')
  const [dailyFilter, setDailyFilter] = useState('all')
  const [editingEntry, setEditingEntry] = useState(null)
  const [editingExpense, setEditingExpense] = useState(null)

  return (
    <div className="screen">
      <div className="range-switch">
        {VIEW_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={`range-switch__item${viewMode === mode.id ? ' is-active' : ''}`}
            onClick={() => setViewMode(mode.id)}
          >
            {mode.label}
          </button>
        ))}
      </div>

      {viewMode === 'daily' ? (
        <DailyHistory
          dayEntries={dayEntries}
          expenses={expenses}
          filter={dailyFilter}
          setFilter={setDailyFilter}
          setEditingEntry={setEditingEntry}
          setEditingExpense={setEditingExpense}
          deleteDayEntry={deleteDayEntry}
          deleteExpense={deleteExpense}
        />
      ) : (
        <PeriodHistory
          viewMode={viewMode}
          dayEntries={dayEntries}
          expenses={expenses}
          monthlyPayments={monthlyPayments}
        />
      )}

      {editingEntry && (
        <EditDayEntrySheet
          entry={editingEntry}
          onSave={(updates) => {
            upsertDayEntry({ id: editingEntry.id, ...updates })
            setEditingEntry(null)
          }}
          onClose={() => setEditingEntry(null)}
        />
      )}

      {editingExpense && (
        <EditExpenseSheet
          expense={editingExpense}
          onSave={(updates) => {
            updateExpense(editingExpense.id, updates)
            setEditingExpense(null)
          }}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  )
}

/**
 * Day-by-day view: every work entry and expense, editable/deletable.
 */
function DailyHistory({
  dayEntries,
  expenses,
  filter,
  setFilter,
  setEditingEntry,
  setEditingExpense,
  deleteDayEntry,
  deleteExpense
}) {
  const groups = useMemo(() => {
    const dates = new Set([...dayEntries.map((e) => e.date), ...expenses.map((e) => e.date)])
    return [...dates]
      .sort((a, b) => (a < b ? 1 : -1))
      .map((date) => ({
        date,
        entry: dayEntries.find((e) => e.date === date) || null,
        expenses: expenses.filter((e) => e.date === date)
      }))
      .filter((group) => {
        if (filter === 'work') return group.entry !== null
        if (filter === 'expenses') return group.expenses.length > 0
        return true
      })
  }, [dayEntries, expenses, filter])

  const categoryLabel = (id) => EXPENSE_CATEGORIES.find((c) => c.id === id)?.label || id

  return (
    <>
      <div className="range-switch">
        {DAILY_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={`range-switch__item${filter === f.id ? ' is-active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__title">Nothing here yet</div>
          <div className="empty-state__body">Entries you log will show up here, grouped by day.</div>
        </div>
      ) : (
        groups.map((group) => (
          <div key={group.date} className="history-group">
            <div className="history-group__label">{formatDateLong(group.date)}</div>

            {group.entry && (filter === 'all' || filter === 'work') && (
              <div className="slip">
                <div className="slip__row">
                  <div className="slip__main">
                    <div className="slip__title">{group.entry.worked ? 'Worked' : 'Day off'}</div>
                    <div className="slip__meta">
                      {group.entry.worked
                        ? `${formatHours(group.entry.hoursWorked)} worked${
                            group.entry.note ? ` · ${group.entry.note}` : ''
                          }`
                        : group.entry.note || 'No work logged'}
                    </div>
                  </div>
                  {group.entry.worked && (
                    <div className="slip__amount is-positive">{formatCurrency(group.entry.income)}</div>
                  )}
                </div>
                <div className="slip__actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--small"
                    onClick={() => setEditingEntry(group.entry)}
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--small"
                    onClick={() => deleteDayEntry(group.entry.id)}
                  >
                    <Trash2 size={14} />
                    Delete
                  </button>
                </div>
              </div>
            )}

            {(filter === 'all' || filter === 'expenses') &&
              group.expenses.map((expense) => (
                <div className="slip" key={expense.id}>
                  <div className="slip__row">
                    <div className="slip__main">
                      <div className="slip__title">{categoryLabel(expense.category)}</div>
                      {expense.note && <div className="slip__meta">{expense.note}</div>}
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
                    <button
                      type="button"
                      className="btn btn--secondary btn--small"
                      onClick={() => setEditingExpense(expense)}
                    >
                      <Pencil size={14} />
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
        ))
      )}
    </>
  )
}

/**
 * Aggregated weekly / monthly / yearly reports — read-only summaries
 * built with the same calculation logic as the dashboard.
 */
function PeriodHistory({ viewMode, dayEntries, expenses, monthlyPayments }) {
  const periodKeyFn = PERIOD_KEY_FN[viewMode]
  const labelType = PERIOD_LABEL_TYPE[viewMode]
  const rangeType = SUMMARY_RANGE_TYPE[viewMode]
  const [printingKey, setPrintingKey] = useState(null) // null = print everything shown

  const periods = useMemo(() => {
    const keys = new Set([
      ...dayEntries.map((e) => periodKeyFn(e.date)),
      ...expenses.map((e) => periodKeyFn(e.date))
    ])

    return [...keys]
      .sort((a, b) => (a < b ? 1 : -1))
      .map((key) => {
        const periodEntries = dayEntries.filter((e) => periodKeyFn(e.date) === key)
        const periodExpenses = expenses.filter((e) => periodKeyFn(e.date) === key)
        const summary = buildSummary(periodEntries, periodExpenses, [], monthlyPayments, rangeType)
        return { key, summary }
      })
  }, [dayEntries, expenses, monthlyPayments, periodKeyFn, rangeType])

  // Reset to "print everything" once the print dialog closes, and make
  // sure we don't leave the single-period class applied afterwards.
  useEffect(() => {
    function handleAfterPrint() {
      document.body.classList.remove('print-single')
      setPrintingKey(null)
    }
    window.addEventListener('afterprint', handleAfterPrint)
    return () => window.removeEventListener('afterprint', handleAfterPrint)
  }, [])

  function printAll() {
    document.body.classList.remove('print-single')
    setPrintingKey(null)
    window.requestAnimationFrame(() => window.print())
  }

  function printOne(key) {
    document.body.classList.add('print-single')
    setPrintingKey(key)
    window.requestAnimationFrame(() => window.print())
  }

  if (periods.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state__title">Nothing here yet</div>
        <div className="empty-state__body">
          Once you've logged some {viewMode === 'weekly' ? 'days' : viewMode === 'monthly' ? 'weeks' : 'months'},
          summaries will show up here.
        </div>
      </div>
    )
  }

  const reportTitle = `${viewMode[0].toUpperCase()}${viewMode.slice(1)} report`
  const generatedOn = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  return (
    <div className="history-group">
      <div className="print-report-header">
        <div className="print-report-header__title">Route Ledger — {reportTitle}</div>
        <div className="print-report-header__meta">Generated {generatedOn}</div>
      </div>

      <button type="button" className="btn btn--secondary btn--block print-button" onClick={printAll}>
        <Printer size={16} />
        Print {viewMode} report
      </button>

      {periods.map(({ key, summary }) => (
        <div
          className={`card profit-breakdown${printingKey === key ? ' is-print-target' : ''}`}
          key={key}
          data-period-card
        >
          <div className="slip__row" style={{ alignItems: 'center' }}>
            <div className="section-title" style={{ margin: 0 }}>
              {formatPeriodLabel(key, labelType)}
            </div>
            <button
              type="button"
              className="icon-button print-button"
              aria-label={`Print ${formatPeriodLabel(key, labelType)}`}
              onClick={() => printOne(key)}
            >
              <Printer size={15} />
            </button>
          </div>

          <div className="profit-row">
            <span>Income</span>
            <span className="profit-row__value">{formatCurrency(summary.totalIncome)}</span>
          </div>
          <div className="profit-row">
            <span>Expenses (affects earnings)</span>
            <span className="profit-row__value is-negative">-{formatCurrency(summary.expensesAffecting)}</span>
          </div>
          <div className="profit-row">
            <span>Non-profit expenses</span>
            <span className="profit-row__value is-negative">-{formatCurrency(summary.expensesNonAffecting)}</span>
          </div>
          {viewMode !== 'weekly' && (
            <div className="profit-row">
              <span>Monthly payments {viewMode === 'yearly' ? '(x12)' : ''}</span>
              <span className="profit-row__value is-negative">
                -{formatCurrency(summary.monthlyPaymentsAffecting)}
              </span>
            </div>
          )}

          <div className="profit-row">
            <span>Basic profit</span>
            <span className={`profit-row__value${summary.basicProfit < 0 ? ' is-negative' : ''}`}>
              {formatCurrency(summary.basicProfit)}
            </span>
          </div>
          <div className="profit-row profit-row--total">
            <span>Full profit</span>
            <span className={`profit-row__value${summary.fullProfit < 0 ? ' is-negative' : ''}`}>
              {formatCurrency(summary.fullProfit)}
            </span>
          </div>

          <div className="profit-row">
            <span>Hours worked</span>
            <span className="profit-row__value">{formatHours(summary.totalHours)}</span>
          </div>
          <div className="profit-row">
            <span>Days worked</span>
            <span className="profit-row__value">{summary.daysWorked}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function EditDayEntrySheet({ entry, onSave, onClose }) {
  const [date, setDate] = useState(entry.date)
  const [worked, setWorked] = useState(entry.worked)
  const [hoursWorked, setHoursWorked] = useState(entry.hoursWorked ? String(entry.hoursWorked) : '')
  const [income, setIncome] = useState(entry.income ? String(entry.income) : '')
  const [note, setNote] = useState(entry.note || '')

  function handleSubmit(e) {
    e.preventDefault()
    onSave({
      date,
      worked,
      hoursWorked: worked ? Number(hoursWorked) || 0 : 0,
      income: worked ? Number(income) || 0 : 0,
      note: note.trim()
    })
  }

  return (
    <Sheet title="Edit daily entry" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field__label" htmlFor="edit-entry-date">
            Date
          </label>
          <input
            id="edit-entry-date"
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <span className="field__label">Did you work?</span>
          <div className="toggle-group">
            <button
              type="button"
              className={`toggle-group__item${worked ? ' is-active' : ''}`}
              onClick={() => setWorked(true)}
            >
              Yes
            </button>
            <button
              type="button"
              className={`toggle-group__item${!worked ? ' is-active' : ''}`}
              onClick={() => setWorked(false)}
            >
              No
            </button>
          </div>
        </div>
        {worked && (
          <>
            <div className="field field--amount">
              <label className="field__label" htmlFor="edit-entry-hours">
                Hours worked
              </label>
              <input
                id="edit-entry-hours"
                type="number"
                inputMode="decimal"
                step="0.25"
                min="0"
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
              />
            </div>
            <div className="field field--amount">
              <label className="field__label" htmlFor="edit-entry-income">
                Income earned (£)
              </label>
              <input
                id="edit-entry-income"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
              />
            </div>
          </>
        )}
        <div className="field">
          <label className="field__label" htmlFor="edit-entry-note">
            Note
          </label>
          <input id="edit-entry-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <div className="sheet__row">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save changes
          </button>
        </div>
      </form>
    </Sheet>
  )
}

function EditExpenseSheet({ expense, onSave, onClose }) {
  const [date, setDate] = useState(expense.date)
  const [category, setCategory] = useState(expense.category)
  const [amount, setAmount] = useState(String(expense.amount))
  const [affectsEarnings, setAffectsEarnings] = useState(expense.affectsEarnings !== false)
  const [note, setNote] = useState(expense.note || '')

  function handleSubmit(e) {
    e.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0) return
    onSave({ date, category, amount: value, affectsEarnings, note: note.trim(), receiptUrl: expense.receiptUrl || null })
  }

  return (
    <Sheet title="Edit expense" onClose={onClose}>
      <form className="form" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field__label" htmlFor="edit-expense-date">
            Date
          </label>
          <input
            id="edit-expense-date"
            type="date"
            value={date}
            max={todayISO()}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="field">
          <span className="field__label">Category</span>
          <div className="chip-grid">
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`chip${category === cat.id ? ' is-active' : ''}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
        <div className="field field--amount">
          <label className="field__label" htmlFor="edit-expense-amount">
            Amount (£)
          </label>
          <input
            id="edit-expense-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        <div className="field">
          <span className="field__label">Affects earnings?</span>
          <div className="toggle-group">
            <button
              type="button"
              className={`toggle-group__item${affectsEarnings ? ' is-active' : ''}`}
              onClick={() => setAffectsEarnings(true)}
            >
              Yes
            </button>
            <button
              type="button"
              className={`toggle-group__item${!affectsEarnings ? ' is-active' : ''}`}
              onClick={() => setAffectsEarnings(false)}
            >
              No
            </button>
          </div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="edit-expense-note">
            Note
          </label>
          <input id="edit-expense-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        {expense.receiptUrl && (
          <a href={expense.receiptUrl} target="_blank" rel="noreferrer" className="badge badge--neutral" style={{ alignSelf: 'flex-start' }}>
            <ImageIcon size={12} />
            View receipt photo
          </a>
        )}
        <div className="sheet__row">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save changes
          </button>
        </div>
      </form>
    </Sheet>
  )
}
