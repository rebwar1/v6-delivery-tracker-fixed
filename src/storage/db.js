/**
 * Storage layer for Route Ledger.
 *
 * Everything goes through this module. Today it's backed by
 * localStorage so the app works fully offline with zero setup.
 *
 * To upgrade later:
 *  - Swap the implementations of readAll/writeAll for IndexedDB calls,
 *    or
 *  - Add a sync queue here that pushes/pulls from Firebase/Supabase
 *    while keeping the same get/add/update/remove API used by the
 *    rest of the app.
 *
 * No component should touch localStorage directly — always go
 * through the repositories exported below.
 */

const KEYS = {
  dayEntries: 'rl_day_entries',
  expenses: 'rl_expenses',
  debts: 'rl_debts',
  monthlyPayments: 'rl_monthly_payments'
}

function readAll(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch (err) {
    console.error(`Route Ledger: failed to read ${key}`, err)
    return []
  }
}

function writeAll(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items))
    return true
  } catch (err) {
    console.error(`Route Ledger: failed to write ${key}`, err)
    return false
  }
}

/**
 * Creates a simple CRUD repository over a localStorage array.
 * @param {string} key
 */
function createRepository(key) {
  return {
    getAll() {
      return readAll(key)
    },
    add(item) {
      const items = readAll(key)
      items.push(item)
      writeAll(key, items)
      return item
    },
    update(id, updates) {
      const items = readAll(key)
      const index = items.findIndex((item) => item.id === id)
      if (index === -1) return null
      items[index] = { ...items[index], ...updates }
      writeAll(key, items)
      return items[index]
    },
    remove(id) {
      const items = readAll(key)
      const next = items.filter((item) => item.id !== id)
      writeAll(key, next)
      return next.length !== items.length
    },
    replaceAll(items) {
      writeAll(key, items)
    }
  }
}

export const dayEntriesRepo = createRepository(KEYS.dayEntries)
export const expensesRepo = createRepository(KEYS.expenses)
export const debtsRepo = createRepository(KEYS.debts)
export const monthlyPaymentsRepo = createRepository(KEYS.monthlyPayments)

/**
 * Exports every stored record as a single JSON blob — used by the
 * in-app backup feature and useful before any future cloud-sync
 * migration.
 */
export function exportAllData() {
  return {
    app: 'route-ledger',
    version: 1,
    exportedAt: new Date().toISOString(),
    dayEntries: dayEntriesRepo.getAll(),
    expenses: expensesRepo.getAll(),
    monthlyPayments: monthlyPaymentsRepo.getAll(),
    debts: debtsRepo.getAll()
  }
}

/**
 * Restores data from a JSON blob produced by exportAllData().
 * Replaces all existing data for any key present in the import.
 * @param {{dayEntries?: any[], expenses?: any[], monthlyPayments?: any[], debts?: any[]}} data
 */
export function importAllData(data) {
  if (Array.isArray(data.dayEntries)) dayEntriesRepo.replaceAll(data.dayEntries)
  if (Array.isArray(data.expenses)) expensesRepo.replaceAll(data.expenses)
  if (Array.isArray(data.monthlyPayments)) monthlyPaymentsRepo.replaceAll(data.monthlyPayments)
  if (Array.isArray(data.debts)) debtsRepo.replaceAll(data.debts)
}
