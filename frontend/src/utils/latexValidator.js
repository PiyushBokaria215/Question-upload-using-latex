/**
 * LaTeX Validator — client-side validation for LaTeX content.
 * Returns an array of error objects: { line, column, message, severity }
 */

export function validateLatex(content) {
  const errors = [];
  if (!content || content.trim() === '') return errors;

  const lines = content.split('\n');

  // ── Brace matching ──────────────────────────────────────────────
  const braceStack = [];
  lines.forEach((line, lineIdx) => {
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '\\') { col++; continue; }
      if (ch === '{') braceStack.push({ line: lineIdx + 1, col: col + 1 });
      if (ch === '}') {
        if (braceStack.length === 0) {
          errors.push({
            line: lineIdx + 1,
            column: col + 1,
            message: 'Unmatched closing brace }',
            severity: 'error'
          });
        } else {
          braceStack.pop();
        }
      }
    }
  });
  braceStack.forEach(b => {
    errors.push({
      line: b.line,
      column: b.col,
      message: 'Unmatched opening brace {',
      severity: 'error'
    });
  });

  // ── Environment matching ────────────────────────────────────────
  const envRegex = /\\(begin|end)\{([^}]+)\}/g;
  const envStack = [];
  lines.forEach((line, lineIdx) => {
    envRegex.lastIndex = 0;
    let match;
    while ((match = envRegex.exec(line)) !== null) {
      if (match[1] === 'begin') {
        envStack.push({ name: match[2], line: lineIdx + 1, col: match.index + 1 });
      } else {
        if (envStack.length === 0 || envStack[envStack.length - 1].name !== match[2]) {
          errors.push({
            line: lineIdx + 1,
            column: match.index + 1,
            message: `Unmatched \\end{${match[2]}}`,
            severity: 'error'
          });
        } else {
          envStack.pop();
        }
      }
    }
  });
  envStack.forEach(e => {
    errors.push({
      line: e.line,
      column: e.col,
      message: `Unclosed environment \\begin{${e.name}}`,
      severity: 'error'
    });
  });

  // ── Math delimiter matching ─────────────────────────────────────
  let inInline = false, inBlock = false;
  let inlineStart = null, blockStart = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (let j = 0; j < line.length; j++) {
      if (line[j] === '\\') { j++; continue; }
      if (line[j] === '$' && line[j + 1] === '$') {
        if (inBlock) { inBlock = false; blockStart = null; }
        else if (!inInline) { inBlock = true; blockStart = { line: i + 1, col: j + 1 }; }
        j++;
      } else if (line[j] === '$') {
        if (inInline) { inInline = false; inlineStart = null; }
        else if (!inBlock) { inInline = true; inlineStart = { line: i + 1, col: j + 1 }; }
      }
    }
  }
  if (inInline && inlineStart) {
    errors.push({
      line: inlineStart.line,
      column: inlineStart.col,
      message: 'Unclosed inline math delimiter $',
      severity: 'error'
    });
  }
  if (inBlock && blockStart) {
    errors.push({
      line: blockStart.line,
      column: blockStart.col,
      message: 'Unclosed block math delimiter $$',
      severity: 'error'
    });
  }

  // ── Empty math blocks ──────────────────────────────────────────
  lines.forEach((line, lineIdx) => {
    const emptyBlock = line.indexOf('$$$$');
    if (emptyBlock !== -1) {
      errors.push({
        line: lineIdx + 1,
        column: emptyBlock + 1,
        message: 'Empty block math $$$$',
        severity: 'warning'
      });
    }
    // empty inline $$ (but not block $$)
    for (let k = 0; k < line.length - 1; k++) {
      if (line[k] === '$' && line[k + 1] === '$' && (k === 0 || line[k - 1] !== '$') && (k + 2 >= line.length || line[k + 2] !== '$')) {
        // This could be a block delimiter, skip
      }
    }
  });

  // Sort errors by line number
  errors.sort((a, b) => a.line - b.line || a.column - b.column);
  return errors;
}

/**
 * Quick check — returns true if content has no errors
 */
export function isValidLatex(content) {
  return validateLatex(content).length === 0;
}
