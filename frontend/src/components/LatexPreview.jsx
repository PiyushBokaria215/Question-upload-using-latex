import React, { useMemo } from 'react';
import 'katex/dist/katex.min.css';
import { BlockMath, InlineMath } from 'react-katex';

/**
 * Renders mixed text + LaTeX content with graceful error handling.
 * Supports:
 *   - $$...$$ for block math
 *   - $...$ for inline math
 *   - Plain text between math delimiters
 */
function renderContent(text) {
  if (!text) return <span className="preview-placeholder">Nothing to preview yet…</span>;

  // Split on block math ($$...$$) and inline math ($...$)
  const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$]*?\$)/g);

  return parts.map((part, index) => {
    // Block math: $$...$$
    if (part.startsWith('$$') && part.endsWith('$$') && part.length > 4) {
      const math = part.slice(2, -2).trim();
      if (!math) return null;
      try {
        return <BlockMath key={index} math={math} />;
      } catch (e) {
        return (
          <div key={index} className="preview-error">
            <span className="preview-error-label">Parse Error</span>
            <code>{math}</code>
            <span className="preview-error-msg">{e.message}</span>
          </div>
        );
      }
    }

    // Inline math: $...$
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const math = part.slice(1, -1);
      if (!math) return null;
      try {
        return <InlineMath key={index} math={math} />;
      } catch (e) {
        return (
          <span key={index} className="preview-error-inline">
            <code>{math}</code>
            <span className="preview-error-msg">{e.message}</span>
          </span>
        );
      }
    }

    // Plain text — preserve line breaks
    if (!part) return null;
    return (
      <span key={index}>
        {part.split('\n').map((line, li) => (
          <React.Fragment key={li}>
            {li > 0 && <br />}
            {line}
          </React.Fragment>
        ))}
      </span>
    );
  });
}

export default function LatexPreview({ content, label }) {
  const rendered = useMemo(() => renderContent(content), [content]);

  return (
    <div className="latex-preview">
      {label && <div className="preview-label">{label}</div>}
      <div className="preview-content">
        {rendered}
      </div>
    </div>
  );
}
