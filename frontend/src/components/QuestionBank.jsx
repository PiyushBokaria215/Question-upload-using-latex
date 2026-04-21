import React, { useState } from 'react';
import LatexPreview from './LatexPreview';

const STATUS_COLORS = {
  pending: '#f59e0b',
  approved: '#22c55e',
  rejected: '#ef4444'
};

const TYPE_LABELS = {
  MCQ: 'Multiple Choice',
  MSQ: 'Multiple Select',
  NAT: 'Numerical Answer',
  CTQ: 'Comprehension'
};

export default function QuestionBank({ questions, onDelete, onRefresh }) {
  const [expandedId, setExpandedId] = useState(null);

  if (questions.length === 0) {
    return (
      <div className="question-bank-empty">
        <div className="empty-icon">📝</div>
        <p>No questions uploaded yet.</p>
        <p className="text-muted">Upload your first question above to get started.</p>
      </div>
    );
  }

  return (
    <div className="question-bank">
      <div className="bank-header">
        <span className="bank-count">{questions.length} question{questions.length !== 1 ? 's' : ''}</span>
        <button className="btn btn-ghost" onClick={onRefresh}>↻ Refresh</button>
      </div>
      <div className="bank-list">
        {questions.map(q => (
          <div key={q.question_id} className="bank-item">
            <div className="bank-item-header" onClick={() => setExpandedId(expandedId === q.question_id ? null : q.question_id)}>
              <div className="bank-item-left">
                <span className="bank-id">#{q.question_id}</span>
                <span className="bank-type-badge">{q.question_type}</span>
                <span className="bank-question-preview">
                  {q.question_text.length > 80 ? q.question_text.slice(0, 80) + '…' : q.question_text}
                </span>
              </div>
              <div className="bank-item-right">
                <span className="bank-status" style={{ color: STATUS_COLORS[q.validation_status] }}>
                  {q.validation_status}
                </span>
                <span className="bank-expand">{expandedId === q.question_id ? '▾' : '▸'}</span>
              </div>
            </div>

            {expandedId === q.question_id && (
              <div className="bank-item-expanded">
                <div className="bank-detail-grid">
                  <div className="bank-detail">
                    <span className="detail-label">Type</span>
                    <span>{TYPE_LABELS[q.question_type] || q.question_type}</span>
                  </div>
                  {q.exam_id && (
                    <div className="bank-detail">
                      <span className="detail-label">Exam ID</span>
                      <span>{q.exam_id}</span>
                    </div>
                  )}
                  {q.subject_id && (
                    <div className="bank-detail">
                      <span className="detail-label">Subject ID</span>
                      <span>{q.subject_id}</span>
                    </div>
                  )}
                  {q.topic_id && (
                    <div className="bank-detail">
                      <span className="detail-label">Topic ID</span>
                      <span>{q.topic_id}</span>
                    </div>
                  )}
                  {q.chapter_id && (
                    <div className="bank-detail">
                      <span className="detail-label">Chapter ID</span>
                      <span>{q.chapter_id}</span>
                    </div>
                  )}
                  <div className="bank-detail">
                    <span className="detail-label">Correct Answer</span>
                    <span className="bank-answer">{q.correct_answer}</span>
                  </div>
                  <div className="bank-detail">
                    <span className="detail-label">Created</span>
                    <span>{new Date(q.created_at).toLocaleString()}</span>
                  </div>
                </div>

                <div className="bank-preview-section">
                  <LatexPreview content={q.question_text} label="Question" />
                </div>

                {(q.question_type === 'MCQ' || q.question_type === 'MSQ') && (
                  <div className="bank-options">
                    {['a', 'b', 'c', 'd'].map(opt => q[`option_${opt}`] && (
                      <div key={opt} className="bank-option">
                        <span className="option-label-badge">{opt.toUpperCase()}</span>
                        <LatexPreview content={q[`option_${opt}`]} />
                      </div>
                    ))}
                  </div>
                )}

                {q.solution_text && (
                  <div className="bank-preview-section">
                    <LatexPreview content={q.solution_text} label="Solution" />
                  </div>
                )}

                {q.hint_text && (
                  <div className="bank-preview-section">
                    <LatexPreview content={q.hint_text} label="Hint" />
                  </div>
                )}

                <div className="bank-item-actions">
                  <button className="btn btn-danger-sm" onClick={() => onDelete(q.question_id)}>
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
