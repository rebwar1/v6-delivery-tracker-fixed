/**
 * Date helpers for Route Ledger.
 * All dates are stored and compared as "YYYY-MM-DD" strings (local time).
 */

export function todayISO() {
  return toISODate(new Date())
}

export function toISODate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Returns the ISO date for the Monday of the week containing `date`.
 * @param {Date} date
 */
export function startOfWeek(date) {
  const d = new Date(date)
  const dayOfWeek = d.getDay() // 0 = Sunday
  const diff = (dayOfWeek === 0 ? -6 : 1) - dayOfWeek // shift to Monday
  d.setDate(d.getDate() + diff)
  d.setHours(0, 0, 0, 0)
  return d
}

export function endOfWeek(date) {
  const start = startOfWeek(date)
  const end = new Date(start)
  end.setDate(end.getDate() + 6)
  return end
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
}

export function startOfYear(date) {
  return new Date(date.getFullYear(), 0, 1)
}

export function endOfYear(date) {
  return new Date(date.getFullYear(), 11, 31)
}

/**
 * Returns true if `isoDate` (YYYY-MM-DD) falls within [start, end] inclusive.
 * @param {string} isoDate
 * @param {Date} start
 * @param {Date} end
 */
export function isWithinRange(isoDate, start, end) {
  const time = new Date(isoDate + 'T00:00:00').getTime()
  return time >= start.getTime() && time <= new Date(end).setHours(23, 59, 59, 999)
}

export function formatDateLong(isoDate) {
  const date = new Date(isoDate + 'T00:00:00')
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

export function formatDateShort(isoDate) {
  const date = new Date(isoDate + 'T00:00:00')
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric'
  })
}

export function formatMonthLabel(date) {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

/**
 * Returns a human-readable "Month Year" folder name (e.g. "March 2026")
 * for grouping receipt photos by the month they're dated.
 * @param {string} isoDate - "YYYY-MM-DD"
 */
export function getReceiptFolderName(isoDate) {
  const date = new Date(isoDate + 'T00:00:00')
  return formatMonthLabel(date)
}

export function formatYearLabel(date) {
  return String(date.getFullYear())
}

export function formatWeekLabel(date) {
  const start = startOfWeek(date)
  const end = endOfWeek(date)
  return `${formatDateShort(toISODate(start))} – ${formatDateShort(toISODate(end))}`
}

/**
 * Returns the "YYYY-MM" period key for an ISO date string.
 * @param {string} isoDate
 */
export function getMonthKey(isoDate) {
  return isoDate.slice(0, 7)
}

/**
 * Returns the "YYYY" period key for an ISO date string.
 * @param {string} isoDate
 */
export function getYearKey(isoDate) {
  return isoDate.slice(0, 4)
}

/**
 * Returns the ISO date of the Monday for the week containing `isoDate` —
 * used as a grouping key for weekly reports.
 * @param {string} isoDate
 */
export function getWeekKey(isoDate) {
  const date = new Date(isoDate + 'T00:00:00')
  return toISODate(startOfWeek(date))
}

/**
 * Returns the current "YYYY-MM" period key.
 */
export function currentMonthKey() {
  return getMonthKey(todayISO())
}

/**
 * Formats a period key ("YYYY-MM-DD" week start, "YYYY-MM", or "YYYY")
 * into a human-readable label for the given grouping type.
 * @param {string} key
 * @param {'week'|'month'|'year'} type
 */
export function formatPeriodLabel(key, type) {
  if (type === 'week') {
    const start = new Date(key + 'T00:00:00')
    const end = endOfWeek(start)
    return `${formatDateShort(key)} – ${formatDateShort(toISODate(end))}`
  }
  if (type === 'month') {
    const [year, month] = key.split('-').map(Number)
    return formatMonthLabel(new Date(year, month - 1, 1))
  }
  // year
  return key
}
