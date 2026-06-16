import React from 'react'
import { LayoutDashboard, ClipboardList, Receipt, HandCoins, History } from 'lucide-react'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'log', label: 'Log', icon: ClipboardList },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'debts', label: 'Debts', icon: HandCoins },
  { id: 'history', label: 'History', icon: History }
]

export default function Navigation({ active, onChange }) {
  return (
    <nav className="tab-bar" aria-label="Main navigation">
      <div className="tab-bar__inner">
        {TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = tab.id === active
          return (
            <button
              key={tab.id}
              type="button"
              className={`tab-bar__item${isActive ? ' is-active' : ''}`}
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              {tab.label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
