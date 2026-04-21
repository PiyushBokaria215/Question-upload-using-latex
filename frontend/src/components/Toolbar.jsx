import React from 'react';
import { getQuestionTemplate } from '../utils/questionParser';

const LATEX_GROUPS = [
  {
    label: 'Math',
    items: [
      { label: 'Fraction', insert: '\\frac{}{}', cursorOffset: 6, tip: '\\frac{a}{b}' },
      { label: 'x²', insert: '^{}', cursorOffset: 2, tip: 'Superscript' },
      { label: 'x₂', insert: '_{}', cursorOffset: 2, tip: 'Subscript' },
      { label: '√', insert: '\\sqrt{}', cursorOffset: 6, tip: '\\sqrt{x}' },
      { label: '∫', insert: '\\int_{}^{}', cursorOffset: 6, tip: 'Integral' },
      { label: '∑', insert: '\\sum_{i=1}^{n}', cursorOffset: 14, tip: 'Summation' },
      { label: 'lim', insert: '\\lim_{x \\to }', cursorOffset: 12, tip: 'Limit' },
    ]
  },
  {
    label: 'Greek',
    items: [
      { label: 'α', insert: '\\alpha', cursorOffset: 6, tip: 'alpha' },
      { label: 'β', insert: '\\beta', cursorOffset: 5, tip: 'beta' },
      { label: 'γ', insert: '\\gamma', cursorOffset: 6, tip: 'gamma' },
      { label: 'θ', insert: '\\theta', cursorOffset: 6, tip: 'theta' },
      { label: 'λ', insert: '\\lambda', cursorOffset: 7, tip: 'lambda' },
      { label: 'π', insert: '\\pi', cursorOffset: 3, tip: 'pi' },
      { label: 'σ', insert: '\\sigma', cursorOffset: 6, tip: 'sigma' },
      { label: 'ω', insert: '\\omega', cursorOffset: 6, tip: 'omega' },
    ]
  },
  {
    label: 'Symbols',
    items: [
      { label: '±', insert: '\\pm', cursorOffset: 3, tip: 'Plus-minus' },
      { label: '×', insert: '\\times', cursorOffset: 6, tip: 'Times' },
      { label: '÷', insert: '\\div', cursorOffset: 4, tip: 'Division' },
      { label: '≠', insert: '\\neq', cursorOffset: 4, tip: 'Not equal' },
      { label: '≤', insert: '\\leq', cursorOffset: 4, tip: 'Less or equal' },
      { label: '≥', insert: '\\geq', cursorOffset: 4, tip: 'Greater or equal' },
      { label: '∞', insert: '\\infty', cursorOffset: 6, tip: 'Infinity' },
      { label: '→', insert: '\\rightarrow', cursorOffset: 11, tip: 'Arrow' },
    ]
  },
  {
    label: 'Delimiters',
    items: [
      { label: '$ … $', insert: '$$', cursorOffset: 1, tip: 'Inline math' },
      { label: '$$ … $$', insert: '$$\n\n$$', cursorOffset: 3, tip: 'Block math' },
      { label: 'Matrix', insert: '\\begin{pmatrix}\n  a & b \\\\\\\\\n  c & d\n\\end{pmatrix}', cursorOffset: 17, tip: 'Matrix' },
    ]
  },
];

export default function Toolbar({ onInsert }) {
  const handleInsertTemplate = (type) => {
    const template = getQuestionTemplate(type);
    onInsert('\n\n' + template + '\n', 2);
  };

  return (
    <div className="toolbar">
      {/* Question template buttons */}
      <div className="toolbar-group toolbar-group-primary">
        <span className="toolbar-group-label">Templates</span>
        <div className="toolbar-buttons">
          <button type="button" className="toolbar-btn toolbar-btn-accent" title="Insert MCQ template" onClick={() => handleInsertTemplate('MCQ')}>+ MCQ</button>
          <button type="button" className="toolbar-btn toolbar-btn-accent" title="Insert MSQ template" onClick={() => handleInsertTemplate('MSQ')}>+ MSQ</button>
          <button type="button" className="toolbar-btn toolbar-btn-accent" title="Insert NAT template" onClick={() => handleInsertTemplate('NAT')}>+ NAT</button>
          <button type="button" className="toolbar-btn toolbar-btn-accent" title="Insert CTQ template" onClick={() => handleInsertTemplate('CTQ')}>+ CTQ</button>
        </div>
      </div>

      <div className="toolbar-divider" />

      {/* LaTeX snippet buttons */}
      {LATEX_GROUPS.map(group => (
        <div key={group.label} className="toolbar-group">
          <span className="toolbar-group-label">{group.label}</span>
          <div className="toolbar-buttons">
            {group.items.map(item => (
              <button
                key={item.label}
                className="toolbar-btn"
                title={item.tip}
                type="button"
                onClick={() => onInsert(item.insert, item.cursorOffset)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
