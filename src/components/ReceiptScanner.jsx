import React, { useRef, useEffect, useState } from 'react'
import { Camera, Loader2, AlertCircle } from 'lucide-react'
import { resizeImageFile } from '../utils/imageUtils'
import { todayISO, getReceiptFolderName } from '../utils/dateHelpers'

/**
 * "Scan receipt" button. Opens the camera (or photo library) on tap,
 * resizes the chosen photo, then:
 *  1. sends it to scan-receipt to read amount/date/category/merchant
 *  2. uploads it to upload-receipt for storage in a "Month Year" folder
 * and calls onResult() with the combined data once done.
 *
 * The hidden file input is mounted on document.body (outside any <form>)
 * to avoid the iOS Safari "did not match the expected pattern" error that
 * occurs when programmatically clicking a file input nested inside a form.
 */
export default function ReceiptScanner({ onResult }) {
  const inputRef = useRef(null)
  const [status, setStatus] = useState('idle') // idle | scanning | uploading | error
  const [errorMessage, setErrorMessage] = useState('')

  // Mount a file input directly on document.body so it is never inside a <form>.
  // iOS Safari blocks programmatic .click() on file inputs that live inside forms.
  useEffect(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;pointer-events:none;'
    input.addEventListener('change', handleChange)
    document.body.appendChild(input)
    inputRef.current = input

    return () => {
      input.removeEventListener('change', handleChange)
      document.body.removeChild(input)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleClick() {
    setStatus('idle')
    setErrorMessage('')
    inputRef.current?.click()
  }

  async function handleChange(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) {
      setStatus('idle')
      return
    }

    setStatus('scanning')
    setErrorMessage('')

    try {
      const { base64, mediaType } = await resizeImageFile(file)

      const scanResponse = await fetch('/.netlify/functions/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mediaType })
      })

      const scanData = await scanResponse.json()

      if (!scanResponse.ok) {
        throw new Error(scanData.error || 'Could not read that receipt.')
      }

      // Best-effort photo upload — never blocks the scanned data.
      setStatus('uploading')
      let receiptUrl = null
      try {
        const folder = getReceiptFolderName(scanData.date || todayISO())
        const uploadResponse = await fetch('/.netlify/functions/upload-receipt', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64, mediaType, folder })
        })
        if (uploadResponse.ok) {
          const uploadData = await uploadResponse.json()
          receiptUrl = uploadData.url || null
        }
      } catch (uploadErr) {
        console.warn('Receipt photo upload failed (continuing without it)', uploadErr)
      }

      setStatus('idle')
      onResult({ ...scanData, receiptUrl })
    } catch (err) {
      console.error('Receipt scan failed', err)
      setStatus('error')
      setErrorMessage(
        err.message === 'Failed to fetch'
          ? "Couldn't reach the receipt scanner — check your connection and try again."
          : err.message || 'Something went wrong reading that receipt.'
      )
    }
  }

  return (
    <div className="field">
      <button
        type="button"
        className="btn btn--secondary btn--block"
        onClick={handleClick}
        disabled={status === 'scanning' || status === 'uploading'}
      >
        {status === 'scanning' ? (
          <>
            <Loader2 size={16} className="spin" />
            Reading receipt…
          </>
        ) : status === 'uploading' ? (
          <>
            <Loader2 size={16} className="spin" />
            Saving photo…
          </>
        ) : (
          <>
            <Camera size={16} />
            Scan receipt
          </>
        )}
      </button>
      {status === 'error' && (
        <p className="field-hint field-hint--error">
          <AlertCircle size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          {errorMessage}
        </p>
      )}
      <p className="field-hint">Snap a photo of a receipt to auto-fill the amount, date, and category below.</p>
    </div>
  )
}
