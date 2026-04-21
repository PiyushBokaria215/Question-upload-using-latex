import React, { useMemo } from 'react';
import LatexPreview from './LatexPreview';

const TYPE_COLORS = {
  MCQ: '#6366f1',
  MSQ: '#8b5cf6',
  NAT: '#06b6d4',
  CTQ: '#f59e0b',
};

/**
 * Renders a list of parsed questions as preview cards.
 */
export default function ParsedPreview({ questions, errors }) {
  if (questions.length === 0 && errors.length === 0) {
    return (
      <div className="parsed-preview-empty">
        <div className="empty-icon">📝</div>
        <p>Start writing questions using the tag format.</p>
        <p className="text-muted">Click a template button above to get started.</p>
      </div>
    );
  }

  return (
    <div className="parsed-preview">
      {/* Error summary */}
      {errors.length > 0 && (
        <div className="parse-errors">
          <div className="parse-errors-header">
            <span className="error-badge">{errors.length}</span>
            {errors.length === 1 ? 'issue' : 'issues'} found
          </div>
          <div className="parse-errors-list">
            {errors.map((err, i) => (
              <div key={i} className={`parse-error-item parse-error-${err.severity}`}>
                {err.line && <span className="error-line">Ln {err.line}</span>}
                <span>{err.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Question cards */}
      {questions.map((q, idx) => (
        <div key={idx} className="question-card">
          <div className="question-card-header">
            <span className="question-number">Q{idx + 1}</span>
            {q.type && (
              <span className="question-type-badge" style={{ background: `${TYPE_COLORS[q.type] || '#6366f1'}20`, color: TYPE_COLORS[q.type] || '#6366f1' }}>
                {q.type}
              </span>
            )}
            <div className="question-meta-tags">
              {q.examId && <span className="meta-tag">Exam: {q.examId}</span>}
              {q.subjectId && <span className="meta-tag">Subj: {q.subjectId}</span>}
              {q.topicId && <span className="meta-tag">Topic: {q.topicId}</span>}
              {q.chapterId && <span className="meta-tag">Ch: {q.chapterId}</span>}
            </div>
          </div>

          {/* Question text */}
          <div className="question-card-body">
            <LatexPreview content={q.questionText} />
          </div>

          {/* Options */}
          {(q.optionA || q.optionB || q.optionC || q.optionD) && (
            <div className="question-options">
              {['A', 'B', 'C', 'D'].map(opt => {
                const val = q[`option${opt}`];
                if (!val) return null;
                const isCorrect = q.correctAnswer && q.correctAnswer.toUpperCase().includes(opt);
                return (
                  <div key={opt} className={`question-option ${isCorrect ? 'question-option-correct' : ''}`}>
                    <span className="option-letter">{opt}</span>
                    <span className="option-content"><LatexPreview content={val} /></span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Correct answer (for non-MCQ) */}
          {q.correctAnswer && !(q.optionA || q.optionB) && (
            <div className="question-answer">
              <span className="answer-label">Answer:</span>
              <span className="answer-value">{q.correctAnswer}</span>
            </div>
          )}

          {/* Solution */}
          {q.solution && (
            <details className="question-solution">
              <summary>Solution</summary>
              <div className="solution-content">
                <LatexPreview content={q.solution} />
              </div>
            </details>
          )}

          {/* Hint */}
          {q.hint && (
            <details className="question-hint">
              <summary>Hint</summary>
              <div className="hint-content">
                <LatexPreview content={q.hint} />
              </div>
            </details>
          )}

          <div className="question-card-footer">
            <span className="footer-line">Line {q._startLine}</span>
            {q.correctAnswer && (q.optionA || q.optionB) && (
              <span className="footer-answer">Ans: {q.correctAnswer}</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
