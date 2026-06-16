/**
 * Calculation logic for Route Ledger.
 *
 * Pure functions only — no storage access, no UI. This keeps the
 * math testable and easy to reuse from the dashboard, history reports,
 * or a future export feature.
 *
 * --- Profit model ---------------------------------------------------
 * Every expense has an `affectsEarnings` flag:
 *   - true  -> always subtracted from income ("Basic profit")
 *   - false -> tracked separately as a non-profit expense, only
 *              subtracted in "Full profit"
 *
 * Monthly recurring payments (rent, insurance, road tax, loans) have
 * their own `affectsProfit` flag and are only folded into "Full
 * profit" for month/year views (see monthsInRange below).
 *
 *   Basic profit = income - (expenses where affectsEarnings = true)
 *   Full profit  = Basic profit
 *                   - (expenses where affectsEarnings = false)
 *                   - (monthly payments where affectsProfit = true)
 * ---------------------------------------------------------------------
 */

import { isWithinRange } from './dateHelpers'

/**
 * @param {{date: string}[]} items
 * @param {Date} [start] - inclusive range start
 * @param {Date} [end] - inclusive range end
 */
export function filterByRange(items, start, end) {
  if (!start || !end) return items
  return items.filter((item) => isWithinRange(item.date, start, end))
}

export function totalIncome(dayEntries) {
  return dayEntries.reduce((sum, entry) => sum + (Number(entry.income) || 0), 0)
}

export function totalHours(dayEntries) {
  return dayEntries.reduce((sum, entry) => sum + (Number(entry.hoursWorked) || 0), 0)
}

export function daysWorked(dayEntries) {
  return dayEntries.filter((entry) => entry.worked).length
}

/**
 * Average income per hour worked. Returns 0 if no hours logged.
 */
export function hourlyRate(dayEntries) {
  const hours = totalHours(dayEntries)
  if (hours <= 0) return 0
  return totalIncome(dayEntries) / hours
}

/**
 * Sums the `amount` field across a list of records.
 */
export function sumAmounts(items) {
  return items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
}

/**
 * Splits expenses into those that count toward profit and those that
 * are tracked separately ("non-profit expenses").
 * @param {import('../models/models').Expense[]} expenses
 */
export function splitExpenses(expenses) {
  const affecting = expenses.filter((e) => e.affectsEarnings !== false)
  const nonAffecting = expenses.filter((e) => e.affectsEarnings === false)
  return { affecting, nonAffecting }
}

/**
 * Sum of every logged one-off expense, regardless of profit impact.
 */
export function totalExpenses(expenses) {
  return sumAmounts(expenses)
}

/**
 * How many months of monthly-payment amounts to include for a given
 * dashboard/report range. Weekly views don't include recurring
 * monthly payments (too granular); monthly views include one month's
 * worth; yearly views include all twelve.
 * @param {'week'|'month'|'year'} rangeType
 */
export function monthsInRange(rangeType) {
  if (rangeType === 'month') return 1
  if (rangeType === 'year') return 12
  return 0
}

/**
 * Computes recurring monthly-payment totals for a given range type.
 * @param {import('../models/models').MonthlyPayment[]} monthlyPayments
 * @param {'week'|'month'|'year'} rangeType
 */
export function monthlyPaymentsBreakdown(monthlyPayments, rangeType) {
  const months = monthsInRange(rangeType)
  const total = sumAmounts(monthlyPayments) * months
  const affecting = monthlyPayments.filter((p) => p.affectsProfit !== false)
  const affectingTotal = sumAmounts(affecting) * months
  return { total, affectingTotal, months }
}

/**
 * Total amount repaid against a single debt.
 * @param {import('../models/models').Debt} debt
 */
export function totalRepaid(debt) {
  return (debt.repayments || []).reduce((sum, r) => sum + (Number(r.amount) || 0), 0)
}

/**
 * Remaining balance on a single debt (never negative).
 * @param {import('../models/models').Debt} debt
 */
export function debtRemaining(debt) {
  const remaining = (Number(debt.amountBorrowed) || 0) - totalRepaid(debt)
  return Math.max(0, remaining)
}

/**
 * Sum of remaining balances across all debts.
 * @param {import('../models/models').Debt[]} debts
 */
export function totalDebtRemaining(debts) {
  return debts.reduce((sum, debt) => sum + debtRemaining(debt), 0)
}

/**
 * Builds a full summary object for a given set of records — used by
 * the dashboard and history reports.
 *
 * @param {import('../models/models').DayEntry[]} dayEntries
 * @param {import('../models/models').Expense[]} expenses
 * @param {import('../models/models').Debt[]} debts
 * @param {import('../models/models').MonthlyPayment[]} monthlyPayments
 * @param {'week'|'month'|'year'} rangeType
 */
export function buildSummary(dayEntries, expenses, debts = [], monthlyPayments = [], rangeType = 'week') {
  const income = totalIncome(dayEntries)
  const { affecting, nonAffecting } = splitExpenses(expenses)
  const expensesAffecting = sumAmounts(affecting)
  const expensesNonAffecting = sumAmounts(nonAffecting)
  const payments = monthlyPaymentsBreakdown(monthlyPayments, rangeType)

  const basicProfit = income - expensesAffecting
  const fullProfit = basicProfit - expensesNonAffecting - payments.affectingTotal

  return {
    totalIncome: income,
    totalHours: totalHours(dayEntries),
    daysWorked: daysWorked(dayEntries),
    hourlyRate: hourlyRate(dayEntries),
    expensesAffecting,
    expensesNonAffecting,
    totalExpenses: expensesAffecting + expensesNonAffecting,
    monthlyPaymentsTotal: payments.total,
    monthlyPaymentsAffecting: payments.affectingTotal,
    monthlyPaymentsMonths: payments.months,
    basicProfit,
    fullProfit,
    totalDebtRemaining: totalDebtRemaining(debts)
  }
}

/**
 * Formats a number as British pounds, e.g. "£1,234.56" or "-£12.00".
 * Hardcoded to GBP/en-GB so the symbol is always £ regardless of the
 * device's locale settings.
 */
export function formatCurrency(value) {
  const safeValue = Number.isFinite(value) ? value : 0
  const sign = safeValue < 0 ? '-' : ''
  const abs = Math.abs(safeValue)
  return `${sign}£${abs.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}

export function formatHours(value) {
  const safeValue = Number.isFinite(value) ? value : 0
  return `${safeValue.toFixed(1)}h`
}
