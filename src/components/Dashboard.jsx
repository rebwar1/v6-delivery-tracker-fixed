import React, { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  formatWeekLabel,
  formatMonthLabel,
  formatYearLabel
} from '../utils/dateHelpers'
import {
  filterByRange,
  buildSummary,
  formatCurrency,
  formatHours
} from '../utils/calculations'

/**
 * Computes the inclusive [start, end] Date range for the given
 * range type and offset (0 = current period, -1 = previous, etc).
 */
function getRange(rangeType, offset) {
  const today = new Date()
  if (rangeType === 'year') {
    const base = new Date(today.getFullYear() + offset, 0, 1)
    return { start: startOfYear(base), end: endOfYear(base), label: formatYearLabel(base) }
  }
  if (rangeType === 'month') {
    const base = new Date(today.getFullYear(), today.getMonth() + offset, 1)
    return { start: startOfMonth(base), end: endOfMonth(base), label: formatMonthLabel(base) }
  }
  const base = new Date(today)
  base.setDate(base.getDate() + offset * 7)
  return { start: startOfWeek(base), end: endOfWeek(base), label: formatWeekLabel(base) }
}

export default function Dashboard({ dayEntries, expenses, debts, monthlyPayments }) {
  const [rangeType, setRangeType] = useState('week')
  const [offset, setOffset] = useState(0)

  const { start, end, label } = useMemo(() => getRange(rangeType, offset), [rangeType, offset])

  const rangeEntries = useMemo(() => filterByRange(dayEntries, start, end), [dayEntries, start, end])
  const rangeExpenses = useMemo(() => filterByRange(expenses, start, end), [expenses, start, end])

  const summary = useMemo(
    () => buildSummary(rangeEntries, rangeExpenses, debts, monthlyPayments, rangeType),
    [rangeEntries, rangeExpenses, debts, monthlyPayments, rangeType]
  )

  const total = summary.totalIncome + summary.expensesAffecting
  const incomePct = total > 0 ? (summary.totalIncome / total) * 100 : 0
  const expensePct = total > 0 ? (summary.expensesAffecting / total) * 100 : 0

  function switchRangeType(type) {
    setRangeType(type)
    setOffset(0)
  }

  return (
    <div className="screen">
      <div className="range-switch">
        <button
          type="button"
          className={`range-switch__item${rangeType === 'week' ? ' is-active' : ''}`}
          onClick={() => switchRangeType('week')}
        >
          Week
        </button>
        <button
          type="button"
          className={`range-switch__item${rangeType === 'month' ? ' is-active' : ''}`}
          onClick={() => switchRangeType('month')}
        >
          Month
        </button>
        <button
          type="button"
          className={`range-switch__item${rangeType === 'year' ? ' is-active' : ''}`}
          onClick={() => switchRangeType('year')}
        >
          Year
        </button>
      </div>

      <div className="range-nav">
        <button
          type="button"
          className="icon-button"
          aria-label="Previous period"
          onClick={() => setOffset((o) => o - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span className="range-nav__label">{label}</span>
        <button
          type="button"
          className="icon-button"
          aria-label="Next period"
          onClick={() => setOffset((o) => o + 1)}
          disabled={offset >= 0}
          style={offset >= 0 ? { opacity: 0.4, cursor: 'default' } : undefined}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="balance-card">
        <div className="balance-card__label">Basic profit</div>
        <div className={`balance-card__value${summary.basicProfit < 0 ? ' is-negative' : ''}`}>
          {formatCurrency(summary.basicProfit)}
        </div>

        <div className="balance-strip" role="img" aria-label="Income versus expenses for this period">
          <div className="balance-strip__segment balance-strip__segment--income" style={{ width: `${incomePct}%` }} />
          <div className="balance-strip__segment balance-strip__segment--expense" style={{ width: `${expensePct}%` }} />
        </div>

        <div className="balance-strip__legend">
          <span>
            <span className="legend-dot legend-dot--income" />
            Income <strong>{formatCurrency(summary.totalIncome)}</strong>
          </span>
          <span>
            <span className="legend-dot legend-dot--expense" />
            Expenses <strong>{formatCurrency(summary.expensesAffecting)}</strong>
          </span>
        </div>
      </div>

      <div className="card profit-breakdown">
        <div className="section-title" style={{ margin: 0 }}>
          Full profit breakdown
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
        {rangeType !== 'week' && (
          <div className="profit-row">
            <span>Monthly payments {rangeType === 'year' ? '(x12)' : ''}</span>
            <span className="profit-row__value is-negative">
              -{formatCurrency(summary.monthlyPaymentsAffecting)}
            </span>
          </div>
        )}
        {rangeType === 'week' && (summary.monthlyPaymentsTotal === 0) && (
          <p className="field-hint">Monthly payments aren't included in weekly figures — switch to Month or Year to see them.</p>
        )}
        <div className="profit-row profit-row--total">
          <span>Full profit</span>
          <span className={`profit-row__value${summary.fullProfit < 0 ? ' is-negative' : ''}`}>
            {formatCurrency(summary.fullProfit)}
          </span>
        </div>
      </div>

      <div className="section-title">This period</div>
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card__label">Hours worked</div>
          <div className="stat-card__value">{formatHours(summary.totalHours)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Days worked</div>
          <div className="stat-card__value">{summary.daysWorked}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Avg hourly rate</div>
          <div className="stat-card__value">{formatCurrency(summary.hourlyRate)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card__label">Debts remaining</div>
          <div className="stat-card__value">{formatCurrency(summary.totalDebtRemaining)}</div>
        </div>
      </div>
    </div>
  )
}
