import { useCallback, useState } from 'react'
import { dayEntriesRepo, expensesRepo, debtsRepo, monthlyPaymentsRepo } from './db'
import { createId } from '../models/models'

/**
 * Central data hook for Route Ledger.
 *
 * Loads day entries, expenses, monthly payments, and debts from
 * storage on mount and keeps them in React state. All mutations go
 * through the returned functions, which write to storage and update
 * state together so the UI never gets out of sync with what's
 * persisted.
 */
export function useLedgerData() {
  const [dayEntries, setDayEntries] = useState(() => dayEntriesRepo.getAll())
  const [expenses, setExpenses] = useState(() => expensesRepo.getAll())
  const [debts, setDebts] = useState(() => debtsRepo.getAll())
  const [monthlyPayments, setMonthlyPayments] = useState(() => monthlyPaymentsRepo.getAll())

  /**
   * Re-reads everything from storage. Used after restoring a backup.
   */
  const reload = useCallback(() => {
    setDayEntries(dayEntriesRepo.getAll())
    setExpenses(expensesRepo.getAll())
    setDebts(debtsRepo.getAll())
    setMonthlyPayments(monthlyPaymentsRepo.getAll())
  }, [])

  // --- Day entries ----------------------------------------------------

  const upsertDayEntry = useCallback((entry) => {
    setDayEntries((prev) => {
      const existingIndex = prev.findIndex((e) => e.date === entry.date && e.id !== entry.id)
      let next
      if (entry.id) {
        // Editing an existing entry
        next = prev.map((e) => (e.id === entry.id ? { ...e, ...entry } : e))
      } else if (existingIndex !== -1) {
        // A new entry for a date that already has one — update it instead
        const existing = prev[existingIndex]
        const merged = { ...existing, ...entry, id: existing.id }
        next = prev.map((e, i) => (i === existingIndex ? merged : e))
      } else {
        next = [...prev, { ...entry, id: createId() }]
      }
      dayEntriesRepo.replaceAll(next)
      return next
    })
  }, [])

  const deleteDayEntry = useCallback((id) => {
    setDayEntries((prev) => {
      const next = prev.filter((e) => e.id !== id)
      dayEntriesRepo.replaceAll(next)
      return next
    })
  }, [])

  // --- Expenses ---------------------------------------------------------

  const addExpense = useCallback((expense) => {
    const item = { ...expense, id: createId() }
    setExpenses((prev) => {
      const next = [...prev, item]
      expensesRepo.replaceAll(next)
      return next
    })
    return item
  }, [])

  const updateExpense = useCallback((id, updates) => {
    setExpenses((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
      expensesRepo.replaceAll(next)
      return next
    })
  }, [])

  const deleteExpense = useCallback((id) => {
    setExpenses((prev) => {
      const next = prev.filter((e) => e.id !== id)
      expensesRepo.replaceAll(next)
      return next
    })
  }, [])

  // --- Monthly payments ---------------------------------------------------

  const addMonthlyPayment = useCallback((payment) => {
    const item = { ...payment, id: createId(), paidPeriods: payment.paidPeriods || [] }
    setMonthlyPayments((prev) => {
      const next = [...prev, item]
      monthlyPaymentsRepo.replaceAll(next)
      return next
    })
    return item
  }, [])

  const updateMonthlyPayment = useCallback((id, updates) => {
    setMonthlyPayments((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
      monthlyPaymentsRepo.replaceAll(next)
      return next
    })
  }, [])

  const deleteMonthlyPayment = useCallback((id) => {
    setMonthlyPayments((prev) => {
      const next = prev.filter((p) => p.id !== id)
      monthlyPaymentsRepo.replaceAll(next)
      return next
    })
  }, [])

  /**
   * Toggles whether a recurring payment is marked as paid for a given
   * "YYYY-MM" period.
   */
  const togglePaidPeriod = useCallback((id, periodKey) => {
    setMonthlyPayments((prev) => {
      const next = prev.map((p) => {
        if (p.id !== id) return p
        const paidPeriods = p.paidPeriods || []
        const isPaid = paidPeriods.includes(periodKey)
        return {
          ...p,
          paidPeriods: isPaid ? paidPeriods.filter((k) => k !== periodKey) : [...paidPeriods, periodKey]
        }
      })
      monthlyPaymentsRepo.replaceAll(next)
      return next
    })
  }, [])

  // --- Debts --------------------------------------------------------------

  const addDebt = useCallback((debt) => {
    const item = { ...debt, id: createId(), repayments: debt.repayments || [] }
    setDebts((prev) => {
      const next = [...prev, item]
      debtsRepo.replaceAll(next)
      return next
    })
    return item
  }, [])

  const updateDebt = useCallback((id, updates) => {
    setDebts((prev) => {
      const next = prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
      debtsRepo.replaceAll(next)
      return next
    })
  }, [])

  const deleteDebt = useCallback((id) => {
    setDebts((prev) => {
      const next = prev.filter((d) => d.id !== id)
      debtsRepo.replaceAll(next)
      return next
    })
  }, [])

  const addRepayment = useCallback((debtId, repayment) => {
    setDebts((prev) => {
      const next = prev.map((d) =>
        d.id === debtId
          ? { ...d, repayments: [...(d.repayments || []), { ...repayment, id: createId() }] }
          : d
      )
      debtsRepo.replaceAll(next)
      return next
    })
  }, [])

  const deleteRepayment = useCallback((debtId, repaymentId) => {
    setDebts((prev) => {
      const next = prev.map((d) =>
        d.id === debtId
          ? { ...d, repayments: (d.repayments || []).filter((r) => r.id !== repaymentId) }
          : d
      )
      debtsRepo.replaceAll(next)
      return next
    })
  }, [])

  return {
    dayEntries,
    expenses,
    debts,
    monthlyPayments,
    reload,
    upsertDayEntry,
    deleteDayEntry,
    addExpense,
    updateExpense,
    deleteExpense,
    addMonthlyPayment,
    updateMonthlyPayment,
    deleteMonthlyPayment,
    togglePaidPeriod,
    addDebt,
    updateDebt,
    deleteDebt,
    addRepayment,
    deleteRepayment
  }
}
