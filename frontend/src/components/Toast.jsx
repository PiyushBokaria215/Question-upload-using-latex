import React, { useState, useCallback, useEffect } from 'react';

/**
 * Toast notification component
 * Usage: <Toast toasts={[...]} onDismiss={(id) => {}} />
 */

let toastIdCounter = 0;

export function createToast(message, type = 'success') {
  return {
    id: ++toastIdCounter,
    message,
    type, // 'success' | 'error' | 'warning'
    timestamp: Date.now()
  };
}

export default function Toast({ toasts, onDismiss }) {
  return (
    <div className="toast-container">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠'
  };

  return (
    <div className={`toast toast-${toast.type}`}>
      <span className="toast-icon">{icons[toast.type]}</span>
      <span className="toast-message">{toast.message}</span>
      <button className="toast-close" onClick={() => onDismiss(toast.id)}>×</button>
    </div>
  );
}
