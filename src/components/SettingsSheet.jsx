import React, { useRef, useState } from 'react'
import { Download, Upload, Check, AlertCircle } from 'lucide-react'
import Sheet from './Sheet'
import { exportAllData, importAllData } from '../storage/db'

export default function SettingsSheet({ onClose, onDataImported }) {
  const fileInputRef = useRef(null)
  const [status, setStatus] = useState(null) // { type: 'success' | 'error', message }

  function handleExport() {
    const data = exportAllData()
    const json = JSON.stringify(data, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)

    const date = new Date().toISOString().slice(0, 10)
    const a = document.createElement('a')
    a.href = url
    a.download = `route-ledger-backup-${date}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setStatus({ type: 'success', message: 'Backup file downloaded.' })
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        importAllData(data)
        onDataImported()
        setStatus({ type: 'success', message: 'Backup restored successfully.' })
      } catch (err) {
        console.error('Route Ledger: failed to import backup', err)
        setStatus({ type: 'error', message: "Couldn't read that file. Make sure it's a Route Ledger backup JSON file." })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <Sheet title="Settings & backup" onClose={onClose}>
      <div className="settings-list">
        <div className="settings-list__item">
          <div>
            <div className="settings-list__label">Currency</div>
            <div className="settings-list__hint">British pounds (£)</div>
          </div>
        </div>
      </div>

      <div className="section-title">Backup</div>
      <p className="field-hint">
        Your data is stored only on this device. Export a backup file regularly, and keep a copy
        somewhere safe (Files app, iCloud, email to yourself) in case you switch phones or
        reinstall the app.
      </p>

      <button type="button" className="btn btn--primary btn--block" onClick={handleExport}>
        <Download size={16} />
        Export backup (.json)
      </button>

      <button type="button" className="btn btn--secondary btn--block" onClick={handleImportClick}>
        <Upload size={16} />
        Import backup (.json)
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />

      {status && (
        <div className={`badge ${status.type === 'success' ? 'badge--positive' : 'badge--negative'}`} style={{ alignSelf: 'flex-start' }}>
          {status.type === 'success' ? <Check size={12} /> : <AlertCircle size={12} />}
          {status.message}
        </div>
      )}

      <p className="field-hint">
        Importing a backup replaces all current data — daily entries, expenses, monthly payments,
        and debts — with the contents of the file.
      </p>

      <button type="button" className="btn btn--secondary btn--block" onClick={onClose}>
        Close
      </button>
    </Sheet>
  )
}
