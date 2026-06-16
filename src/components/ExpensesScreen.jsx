import React, { useState } from 'react'
import ExpenseForm from './ExpenseForm'
import MonthlyPayments from './MonthlyPayments'

export default function ExpensesScreen({
  expenses,
  addExpense,
  updateExpense,
  deleteExpense,
  monthlyPayments,
  addMonthlyPayment,
  updateMonthlyPayment,
  deleteMonthlyPayment,
  togglePaidPeriod
}) {
  const [subTab, setSubTab] = useState('expenses')

  return (
    <div className="screen">
      <div className="range-switch">
        <button
          type="button"
          className={`range-switch__item${subTab === 'expenses' ? ' is-active' : ''}`}
          onClick={() => setSubTab('expenses')}
        >
          Expenses
        </button>
        <button
          type="button"
          className={`range-switch__item${subTab === 'monthly' ? ' is-active' : ''}`}
          onClick={() => setSubTab('monthly')}
        >
          Monthly payments
        </button>
      </div>

      {subTab === 'expenses' ? (
        <ExpenseForm
          expenses={expenses}
          addExpense={addExpense}
          updateExpense={updateExpense}
          deleteExpense={deleteExpense}
        />
      ) : (
        <MonthlyPayments
          monthlyPayments={monthlyPayments}
          addMonthlyPayment={addMonthlyPayment}
          updateMonthlyPayment={updateMonthlyPayment}
          deleteMonthlyPayment={deleteMonthlyPayment}
          togglePaidPeriod={togglePaidPeriod}
        />
      )}
    </div>
  )
}
