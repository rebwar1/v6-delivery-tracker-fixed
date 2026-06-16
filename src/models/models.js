/**
 * Data models for Route Ledger.
 *
 * These shapes are the contract between the storage layer, calculation
 * logic, and UI components. Keeping them in one place makes it easy to
 * swap the storage backend (e.g. localStorage -> IndexedDB -> Supabase)
 * without touching the rest of the app.
 */

/**
 * A single day's work record.
 * @typedef {Object} DayEntry
 * @property {string} id - Unique identifier (uuid)
 * @property {string} date - ISO date string, e.g. "2026-06-13"
 * @property {boolean} worked - Whether the driver worked this day
 * @property {number} hoursWorked - Hours worked (0 if did not work)
 * @property {number} income - Income earned this day (£, 0 if did not work)
 * @property {string} [note] - Optional note
 */

/**
 * @typedef {'fuel'|'repair'|'food'|'other'} ExpenseCategory
 */

/**
 * A single one-off expense record.
 * @typedef {Object} Expense
 * @property {string} id - Unique identifier (uuid)
 * @property {string} date - ISO date string
 * @property {ExpenseCategory} category - Expense category
 * @property {number} amount - Expense amount (£)
 * @property {boolean} affectsEarnings - If true, this expense is subtracted
 *   from income in profit calculations. If false, it's tracked separately
 *   as a "non-profit" expense and only included when the user opts in to
 *   the "full profit" view.
 * @property {string} [note] - Optional note
 * @property {string|null} [receiptUrl] - URL of the scanned receipt photo
 *   (stored in Cloudinary, organized into "Month Year" folders), if any.
 */

/**
 * @typedef {'rent'|'insurance'|'roadTax'|'loan'|'other'} MonthlyPaymentType
 */

/**
 * A recurring monthly payment (rent, insurance, road tax, loan repayment,
 * etc). The same record applies every month — `paidPeriods` tracks which
 * "YYYY-MM" periods have been marked as paid.
 * @typedef {Object} MonthlyPayment
 * @property {string} id - Unique identifier (uuid)
 * @property {string} name - Display name, e.g. "Flat rent" or "Car insurance"
 * @property {MonthlyPaymentType} type - Category of recurring payment
 * @property {number} amount - Amount due each month (£)
 * @property {number} dueDay - Day of the month it's due (1-31)
 * @property {boolean} affectsProfit - If true, included in the "full profit"
 *   calculation for months it applies to.
 * @property {string[]} paidPeriods - List of "YYYY-MM" periods marked paid
 * @property {string} [note] - Optional note
 */

/**
 * A repayment made against a debt.
 * @typedef {Object} Repayment
 * @property {string} id - Unique identifier (uuid)
 * @property {string} date - ISO date string
 * @property {number} amount - Repayment amount (£)
 */

/**
 * A debt or loan record.
 * @typedef {Object} Debt
 * @property {string} id - Unique identifier (uuid)
 * @property {string} name - Person or company the debt is owed to
 * @property {number} amountBorrowed - Original amount borrowed (£)
 * @property {string} dateBorrowed - ISO date string
 * @property {Repayment[]} repayments - List of repayments made
 * @property {string} [note] - Optional note
 */

export const EXPENSE_CATEGORIES = [
  { id: 'fuel', label: 'Fuel' },
  { id: 'repair', label: 'Car repair' },
  { id: 'food', label: 'Food' },
  { id: 'other', label: 'Other' }
]

export const MONTHLY_PAYMENT_TYPES = [
  { id: 'rent', label: 'Rent / house' },
  { id: 'insurance', label: 'Car insurance' },
  { id: 'roadTax', label: 'Road tax' },
  { id: 'loan', label: 'Loan repayment' },
  { id: 'other', label: 'Other' }
]

export function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}
