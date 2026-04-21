import React, { useRef, useMemo, useCallback } from 'react';
import Toolbar from './Toolbar';
import { validateLatex } from '../utils/latexValidator';

export default function LatexEditor({ value, onChange, errors, label, placeholder, minRows = 8 }) {
  const textareaRef = useRef(null);

  const lines = useMemo(() => value.split('\n'), [value]);
  const errorLines = useMemo(() => new Set(errors.map(e => e.line)), [errors]);

  const handleInsert = useCallback((text, cursorOffset) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const before = value.slice(0, start);
    const after = value.slice(end);
    const newValue = before + text + after;
    onChange(newValue);
    // Set cursor position after React re-render
    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + cursorOffset;
      ta.setSelectionRange(pos, pos);
    });
  }, [value, onChange]);

  const handleKeyDown = useCallback((e) => {
    const ta = e.target;
    // Tab inserts 2 spaces
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const before = value.slice(0, start);
      const after = value.slice(ta.selectionEnd);
      onChange(before + '  ' + after);
      requestAnimationFrame(() => {
        ta.setSelectionRange(start + 2, start + 2);
      });
    }
    // Auto-close braces
    if (e.key === '{') {
      e.preventDefault();
      const start = ta.selectionStart;
      const selected = value.slice(ta.selectionStart, ta.selectionEnd);
      const before = value.slice(0, ta.selectionStart);
      const after = value.slice(ta.selectionEnd);
      onChange(before + '{' + selected + '}' + after);
      requestAnimationFrame(() => {
        if (selected) {
          ta.setSelectionRange(start + 1, start + 1 + selected.length);
        } else {
          ta.setSelectionRange(start + 1, start + 1);
        }
      });
    }
  }, [value, onChange]);

  return (
    <div className="latex-editor">
      {label && <label className="editor-label">{label}</label>}
      <Toolbar onInsert={handleInsert} />
      <div className="editor-wrapper">
        <div className="line-numbers" aria-hidden="true">
          {lines.map((_, i) => (
            <div
              key={i}
              className={`line-number ${errorLines.has(i + 1) ? 'line-number-error' : ''}`}
            >
              {i + 1}
            </div>
          ))}
        </div>
        <textarea
          ref={textareaRef}
          className="editor-textarea"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || 'Enter LaTeX content...'}
          rows={Math.max(minRows, lines.length + 1)}
          spellCheck={false}
        />
      </div>
      {errors.length > 0 && (
        <div className="error-panel">
          <div className="error-panel-header">
            <span className="error-icon">✕</span>
            {errors.length} {errors.length === 1 ? 'error' : 'errors'} found
          </div>
          <div className="error-list">
            {errors.map((err, i) => (
              <div key={i} className={`error-item error-${err.severity}`}>
                <span className="error-location">Ln {err.line}, Col {err.column}</span>
                <span className="error-message">{err.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="editor-footer">
        <span className="char-count">{value.length} chars</span>
        <span className="line-count">{lines.length} lines</span>
      </div>
    </div>
  );
}
