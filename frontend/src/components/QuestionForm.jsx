import React, { useState, useMemo, useCallback } from 'react';
import LatexEditor from './LatexEditor';
import LatexPreview from './LatexPreview';
import { validateLatex } from '../utils/latexValidator';

const QUESTION_TYPES = ['MCQ', 'MSQ', 'NAT', 'CTQ'];
const VIDEO_SOURCES = ['youtube', 'vimeo', 'google_drive'];

const initialForm = {
  exam_id: '',
  subject_id: '',
  topic_id: '',
  chapter_id: '',
  question_type: 'MCQ',
  question_text: '',
  option_a: '',
  option_b: '',
  option_c: '',
  option_d: '',
  correct_answer: '',
  solution_text: '',
  hint_text: '',
  has_images: false,
  video_solution_url: '',
  video_source: '',
};

export default function QuestionForm({ onSubmit, loading }) {
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [activeTab, setActiveTab] = useState('question'); // 'question' | 'solution' | 'media'

  const set = useCallback((field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    // Clear field error on change
    setFieldErrors(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const questionLatexErrors = useMemo(() => validateLatex(form.question_text), [form.question_text]);
  const solutionLatexErrors = useMemo(() => validateLatex(form.solution_text), [form.solution_text]);

  const needsOptions = form.question_type === 'MCQ' || form.question_type === 'MSQ';

  const validate = useCallback(() => {
    const errs = {};

    if (!form.question_text.trim()) errs.question_text = 'Question text is required';
    if (questionLatexErrors.length > 0) errs.question_text = 'Fix LaTeX errors before submitting';
    if (!form.correct_answer.trim()) errs.correct_answer = 'Correct answer is required';
    if (needsOptions) {
      if (!form.option_a.trim()) errs.option_a = 'Option A is required for MCQ/MSQ';
      if (!form.option_b.trim()) errs.option_b = 'Option B is required for MCQ/MSQ';
    }
    if (form.video_solution_url && !form.video_source) {
      errs.video_source = 'Select a video source';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }, [form, questionLatexErrors, needsOptions]);

  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      ...form,
      exam_id: form.exam_id ? parseInt(form.exam_id) : null,
      subject_id: form.subject_id ? parseInt(form.subject_id) : null,
      topic_id: form.topic_id ? parseInt(form.topic_id) : null,
      chapter_id: form.chapter_id ? parseInt(form.chapter_id) : null,
      has_images: form.has_images,
    };

    onSubmit(payload, () => {
      setForm(initialForm);
      setFieldErrors({});
      setActiveTab('question');
    });
  }, [form, validate, onSubmit]);

  const handleReset = () => {
    setForm(initialForm);
    setFieldErrors({});
  };

  return (
    <form className="question-form" onSubmit={handleSubmit}>
      {/* ── Metadata Row ────────────────────────────────────────── */}
      <div className="form-section">
        <h3 className="section-title">Question Metadata</h3>
        <div className="form-grid">
          <div className="form-field">
            <label>Question Type <span className="required">*</span></label>
            <select value={form.question_type} onChange={(e) => set('question_type', e.target.value)}>
              {QUESTION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-field">
            <label>Exam ID</label>
            <input type="number" value={form.exam_id} onChange={(e) => set('exam_id', e.target.value)} placeholder="e.g. 1" />
          </div>
          <div className="form-field">
            <label>Subject ID</label>
            <input type="number" value={form.subject_id} onChange={(e) => set('subject_id', e.target.value)} placeholder="e.g. 101" />
          </div>
          <div className="form-field">
            <label>Topic ID</label>
            <input type="number" value={form.topic_id} onChange={(e) => set('topic_id', e.target.value)} placeholder="e.g. 201" />
          </div>
          <div className="form-field">
            <label>Chapter ID</label>
            <input type="number" value={form.chapter_id} onChange={(e) => set('chapter_id', e.target.value)} placeholder="e.g. 301" />
          </div>
        </div>
      </div>

      {/* ── Tab Navigation ──────────────────────────────────────── */}
      <div className="form-tabs">
        <button type="button" className={`tab ${activeTab === 'question' ? 'tab-active' : ''}`} onClick={() => setActiveTab('question')}>
          Question & Options
          {(fieldErrors.question_text || fieldErrors.option_a || fieldErrors.option_b || fieldErrors.correct_answer) && <span className="tab-error-dot" />}
        </button>
        <button type="button" className={`tab ${activeTab === 'solution' ? 'tab-active' : ''}`} onClick={() => setActiveTab('solution')}>
          Solution & Hint
        </button>
        <button type="button" className={`tab ${activeTab === 'media' ? 'tab-active' : ''}`} onClick={() => setActiveTab('media')}>
          Media
          {fieldErrors.video_source && <span className="tab-error-dot" />}
        </button>
      </div>

      {/* ── Question Tab ────────────────────────────────────────── */}
      {activeTab === 'question' && (
        <div className="form-section">
          <div className="editor-preview-split">
            <div className="split-left">
              <LatexEditor
                label="Question Text *"
                value={form.question_text}
                onChange={(v) => set('question_text', v)}
                errors={questionLatexErrors}
                placeholder="Enter your question in LaTeX format...\nExample: What is the value of $\\frac{d}{dx}(x^2)$?"
                minRows={6}
              />
              {fieldErrors.question_text && <div className="field-error">{fieldErrors.question_text}</div>}
            </div>
            <div className="split-right">
              <LatexPreview content={form.question_text} label="Question Preview" />
            </div>
          </div>

          {/* Options (only for MCQ / MSQ) */}
          {needsOptions && (
            <div className="options-section">
              <h4 className="options-title">Answer Options</h4>
              <div className="options-grid">
                {['a', 'b', 'c', 'd'].map(opt => (
                  <div key={opt} className="option-field">
                    <div className="option-header">
                      <label>Option {opt.toUpperCase()} {(opt === 'a' || opt === 'b') && <span className="required">*</span>}</label>
                    </div>
                    <div className="option-input-row">
                      <input
                        type="text"
                        value={form[`option_${opt}`]}
                        onChange={(e) => set(`option_${opt}`, e.target.value)}
                        placeholder={`Enter option ${opt.toUpperCase()} (LaTeX supported)`}
                        className={fieldErrors[`option_${opt}`] ? 'input-error' : ''}
                      />
                      {form[`option_${opt}`] && (
                        <div className="option-preview">
                          <LatexPreview content={form[`option_${opt}`]} />
                        </div>
                      )}
                    </div>
                    {fieldErrors[`option_${opt}`] && <div className="field-error">{fieldErrors[`option_${opt}`]}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Correct Answer */}
          <div className="form-field" style={{ marginTop: '16px' }}>
            <label>Correct Answer <span className="required">*</span></label>
            <input
              type="text"
              value={form.correct_answer}
              onChange={(e) => set('correct_answer', e.target.value)}
              placeholder={needsOptions ? 'e.g. A or A,B for MSQ' : 'Enter the correct answer'}
              className={fieldErrors.correct_answer ? 'input-error' : ''}
            />
            {fieldErrors.correct_answer && <div className="field-error">{fieldErrors.correct_answer}</div>}
          </div>
        </div>
      )}

      {/* ── Solution Tab ────────────────────────────────────────── */}
      {activeTab === 'solution' && (
        <div className="form-section">
          <div className="editor-preview-split">
            <div className="split-left">
              <LatexEditor
                label="Solution Text"
                value={form.solution_text}
                onChange={(v) => set('solution_text', v)}
                errors={solutionLatexErrors}
                placeholder="Enter the detailed solution in LaTeX..."
                minRows={5}
              />
            </div>
            <div className="split-right">
              <LatexPreview content={form.solution_text} label="Solution Preview" />
            </div>
          </div>

          <div className="form-field" style={{ marginTop: '16px' }}>
            <label>Hint Text</label>
            <textarea
              value={form.hint_text}
              onChange={(e) => set('hint_text', e.target.value)}
              placeholder="Enter a hint for students (LaTeX supported)..."
              rows={3}
              className="form-textarea"
            />
            {form.hint_text && (
              <div style={{ marginTop: '8px' }}>
                <LatexPreview content={form.hint_text} label="Hint Preview" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Media Tab ───────────────────────────────────────────── */}
      {activeTab === 'media' && (
        <div className="form-section">
          <div className="form-grid">
            <div className="form-field">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.has_images}
                  onChange={(e) => set('has_images', e.target.checked)}
                />
                Has Images
              </label>
            </div>
          </div>

          <div className="form-grid" style={{ marginTop: '16px' }}>
            <div className="form-field" style={{ gridColumn: 'span 2' }}>
              <label>Video Solution URL</label>
              <input
                type="url"
                value={form.video_solution_url}
                onChange={(e) => set('video_solution_url', e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="form-field">
              <label>Video Source {form.video_solution_url && <span className="required">*</span>}</label>
              <select
                value={form.video_source}
                onChange={(e) => set('video_source', e.target.value)}
                className={fieldErrors.video_source ? 'input-error' : ''}
              >
                <option value="">Select source</option>
                {VIDEO_SOURCES.map(s => (
                  <option key={s} value={s}>{s.replace('_', ' ')}</option>
                ))}
              </select>
              {fieldErrors.video_source && <div className="field-error">{fieldErrors.video_source}</div>}
            </div>
          </div>
        </div>
      )}

      {/* ── Form Actions ────────────────────────────────────────── */}
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={handleReset}>
          Clear
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Uploading…' : 'Upload Question'}
        </button>
      </div>
    </form>
  );
}
