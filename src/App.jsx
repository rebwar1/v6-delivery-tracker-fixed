import React, { useState } from 'react'
import { Settings } from 'lucide-react'
import Navigation from './components/Navigation'
import Dashboard from './components/Dashboard'
import DailyEntryForm from './components/DailyEntryForm'
import ExpensesScreen from './components/ExpensesScreen'
import DebtTracker from './components/DebtTracker'
import HistoryView from './components/HistoryView'
import SettingsSheet from './components/SettingsSheet'
import { useLedgerData } from './storage/useLedgerData'

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [showSettings, setShowSettings] = useState(false)
  const data = useLedgerData()

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  })

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-header__title">
          Route<span>Ledger</span>
        </h1>
        <div className="app-header__actions">
          <span className="app-header__date">{today}</span>
          <button
            type="button"
            className="icon-button"
            aria-label="Settings and backup"
            onClick={() => setShowSettings(true)}
          >
            <Settings size={16} />
          </button>
        </div>
      </header>

      <main>
        {tab === 'dashboard' && (
          <Dashboard
            dayEntries={data.dayEntries}
            expenses={data.expenses}
            debts={data.debts}
            monthlyPayments={data.monthlyPayments}
          />
        )}

        {tab === 'log' && (
          <DailyEntryForm
            dayEntries={data.dayEntries}
            upsertDayEntry={data.upsertDayEntry}
            deleteDayEntry={data.deleteDayEntry}
          />
        )}

        {tab === 'expenses' && (
          <ExpensesScreen
            expenses={data.expenses}
            addExpense={data.addExpense}
            updateExpense={data.updateExpense}
            deleteExpense={data.deleteExpense}
            monthlyPayments={data.monthlyPayments}
            addMonthlyPayment={data.addMonthlyPayment}
            updateMonthlyPayment={data.updateMonthlyPayment}
            deleteMonthlyPayment={data.deleteMonthlyPayment}
            togglePaidPeriod={data.togglePaidPeriod}
          />
        )}

        {tab === 'debts' && (
          <DebtTracker
            debts={data.debts}
            addDebt={data.addDebt}
            updateDebt={data.updateDebt}
            deleteDebt={data.deleteDebt}
            addRepayment={data.addRepayment}
            deleteRepayment={data.deleteRepayment}
          />
        )}

        {tab === 'history' && (
          <HistoryView
            dayEntries={data.dayEntries}
            expenses={data.expenses}
            monthlyPayments={data.monthlyPayments}
            upsertDayEntry={data.upsertDayEntry}
            deleteDayEntry={data.deleteDayEntry}
            updateExpense={data.updateExpense}
            deleteExpense={data.deleteExpense}
          />
        )}
      </main>

      <Navigation active={tab} onChange={setTab} />

      {showSettings && (
        <SettingsSheet
          onClose={() => setShowSettings(false)}
          onDataImported={() => {
            data.reload()
          }}
        />
      )}
    </div>
  )
}
