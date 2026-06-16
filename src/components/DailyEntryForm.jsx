import React, { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { todayISO, formatDateLong } from '../utils/dateHelpers'
import { formatCurrency, formatHours } from '../utils/calculations'

const EMPTY_FORM = {
  id: null,
  date: todayISO(),
  worked: true,
  hoursWorked: '',
  income: '',
  note: ''
}

export default function DailyEntryForm({ dayEntries, upsertDayEntry, deleteDayEntry }) {
  const [form, setForm] = useState(EMPTY_FORM)

  // When the chosen date matches an existing entry, load it into the
  // form so re-saving updates that day instead of creating a duplicate.
  useEffect(() => {
    const existing = dayEntries.find((e) => e.date === form.date)
    if (existing && existing.id !== form.id) {
      setForm({
        id: existing.id,
        date: existing.date,
        worked: existing.worked,
        hoursWorked: existing.hoursWorked ? String(existing.hoursWorked) : '',
        income: existing.income ? String(existing.income) : '',
        note: existing.note || ''
      })
    } else if (!existing && form.id) {
      setForm((f) => ({ ...EMPTY_FORM, date: f.date }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.date])

  function handleSubmit(e) {
    e.preventDefault()
    upsertDayEntry({
      id: form.id || undefined,
      date: form.date,
      worked: form.worked,
      hoursWorked: form.worked ? Number(form.hoursWorked) || 0 : 0,
      income: form.worked ? Number(form.income) || 0 : 0,
      note: form.note.trim()
    })
    setForm({ ...EMPTY_FORM, date: form.date, id: form.id })
  }

  const recentEntries = [...dayEntries]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 7)

  return (
    <div className="screen">
      <div className="section-title">Daily entry</div>
      <form className="form card" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field__label" htmlFor="entry-date">
            Date
          </label>
          <input
            id="entry-date"
            type="date"
            value={form.date}
            max={todayISO()}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
          />
        </div>

        <div className="field">
          <span className="field__label">Did you work today?</span>
          <div className="toggle-group">
            <button
              type="button"
              className={`toggle-group__item${form.worked ? ' is-active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, worked: true }))}
            >
              Yes
            </button>
            <button
              type="button"
              className={`toggle-group__item${!form.worked ? ' is-active' : ''}`}
              onClick={() => setForm((f) => ({ ...f, worked: false }))}
            >
              No
            </button>
          </div>
        </div>

        {form.worked && (
          <>
            <div className="field field--amount">
              <label className="field__label" htmlFor="entry-hours">
                Hours worked
              </label>
              <input
                id="entry-hours"
                type="number"
                inputMode="decimal"
                step="0.25"
                min="0"
                placeholder="0.0"
                value={form.hoursWorked}
                onChange={(e) => setForm((f) => ({ ...f, hoursWorked: e.target.value }))}
              />
            </div>

            <div className="field field--amount">
              <label className="field__label" htmlFor="entry-income">
                Income earned
              </label>
              <input
                id="entry-income"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={form.income}
                onChange={(e) => setForm((f) => ({ ...f, income: e.target.value }))}
              />
            </div>
          </>
        )}

        <div className="field">
          <label className="field__label" htmlFor="entry-note">
            Note (optional)
          </label>
          <input
            id="entry-note"
            type="text"
            placeholder="e.g. busy lunch rush, bonus shift"
            value={form.note}
            onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
          />
        </div>

        <button type="submit" className="btn btn--primary btn--block">
          {form.id ? 'Update entry' : 'Save entry'}
        </button>
      </form>

      <div className="section-title">Recent entries</div>
      {recentEntries.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__title">No entries yet</div>
          <div className="empty-state__body">Log today's shift above to get started.</div>
        </div>
      ) : (
        <div className="history-group">
          {recentEntries.map((entry) => (
            <div className="slip" key={entry.id}>
              <div className="slip__row">
                <div className="slip__main">
                  <div className="slip__title">{formatDateLong(entry.date)}</div>
                  <div className="slip__meta">
                    {entry.worked
                      ? `Worked ${formatHours(entry.hoursWorked)}${entry.note ? ` · ${entry.note}` : ''}`
                      : `Day off${entry.note ? ` · ${entry.note}` : ''}`}
                  </div>
                </div>
                <div className="slip__amount is-positive">
                  {entry.worked ? formatCurrency(entry.income) : '—'}
                </div>
              </div>
              <div className="slip__actions">
                <button
                  type="button"
                  className="btn btn--secondary btn--small"
                  onClick={() => setForm({
                    id: entry.id,
                    date: entry.date,
                    worked: entry.worked,
                    hoursWorked: entry.hoursWorked ? String(entry.hoursWorked) : '',
                    income: entry.income ? String(entry.income) : '',
                    note: entry.note || ''
                  })}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn btn--danger btn--small"
                  onClick={() => deleteDayEntry(entry.id)}
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
