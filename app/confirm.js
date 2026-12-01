'use client'

import { useRef } from 'react'

// Submit button that asks first. Put it inside the <form>; the dialog's confirm button submits that form.
export function ConfirmButton({ title, message, confirmLabel = 'Delete', className, label, children }) {
  const ref = useRef(null)
  return (
    <>
      <button type="button" className={className} aria-label={label} title={label} onClick={() => ref.current.showModal()}>{children}</button>
      <dialog ref={ref} className="confirm" onClick={(e) => e.target === ref.current && ref.current.close()}>
        <div className="confirm-body">
          <h2>{title}</h2>
          {message && <p className="muted">{message}</p>}
          <div className="confirm-actions">
            <button type="button" className="btn secondary" onClick={() => ref.current.close()} autoFocus>Cancel</button>
            <button className="btn danger-solid">{confirmLabel}</button>
          </div>
        </div>
      </dialog>
    </>
  )
}
