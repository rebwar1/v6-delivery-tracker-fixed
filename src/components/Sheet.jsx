import React from 'react'

/**
 * A simple bottom sheet overlay. Pass children for the content and
 * onClose to dismiss when the backdrop is tapped.
 */
export default function Sheet({ title, onClose, children }) {
  return (
    <div className="sheet-overlay" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        {title && <div className="sheet__title">{title}</div>}
        {children}
      </div>
    </div>
  )
}
