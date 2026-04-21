import React, { useState, useEffect, useCallback, useMemo } from 'react';
import LatexEditor from './components/LatexEditor';
import ParsedPreview from './components/ParsedPreview';
import QuestionBank from './components/QuestionBank';
import Toast, { createToast } from './components/Toast';
import { parseQuestions, questionsToPayload, getQuestionTemplate } from './utils/questionParser';
import { validateLatex } from './utils/latexValidator';
import './App.css';

const API = 'http://localhost:5000/api';

const INITIAL_CONTENT = `\\questionStart
\\type MCQ
\\examId 1
\\subjectId 101
\\topicId 201
\\chapterId 301

\\questionText
What is the derivative of $x^2$ with respect to $x$?

\\optionA $2x$
\\optionB $x^2$
\\optionC $2x^2$
\\optionD $x$

\\correctAnswer A

\\solution
Using the power rule: $\\frac{d}{dx}(x^n) = nx^{n-1}$

So $\\frac{d}{dx}(x^2) = 2x$

\\hint
Think about the power rule
\\questionEnd
`;

function App() {
  const [content, setContent] = useState(INITIAL_CONTENT);
  const [savedQuestions, setSavedQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [previewQuestions, setPreviewQuestions] = useState([]);
  const [previewErrors, setPreviewErrors] = useState([]);

  // Parse content in real-time (for status bar counts + upload validation only)
  const { questions: parsedQuestions, errors: parseErrors } = useMemo(
    () => parseQuestions(content),
    [content]
  );

  // Also run LaTeX validation
  const latexErrors = useMemo(() => validateLatex(content), [content]);

  // Combine all errors for the editor
  const allEditorErrors = useMemo(() => {
    const combined = [...latexErrors];
    parseErrors.forEach(e => {
      if (e.line) {
        combined.push({
          line: e.line,
          column: 1,
          message: e.message,
          severity: e.severity
        });
      }
    });
    combined.sort((a, b) => (a.line || 0) - (b.line || 0));
    return combined;
  }, [latexErrors, parseErrors]);

  const hasErrors = parseErrors.some(e => e.severity === 'error');

  // On-demand preview — snapshot current parsed state when button is clicked
  const handleRenderPreview = useCallback(() => {
    const { questions, errors } = parseQuestions(content);
    setPreviewQuestions(questions);
    setPreviewErrors(errors);
  }, [content]);

  // Toast helpers
  const addToast = useCallback((message, type = 'success') => {
    setToasts(prev => [...prev, createToast(message, type)]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Fetch saved questions
  const fetchQuestions = useCallback(async () => {
    try {
      const res = await fetch(`${API}/questions`);
      const data = await res.json();
      setSavedQuestions(data.questions || []);
    } catch {
      addToast('Failed to load questions from server', 'error');
    }
  }, [addToast]);

  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  // Upload all parsed questions
  const handleUpload = useCallback(async () => {
    if (parsedQuestions.length === 0) {
      addToast('No valid questions to upload', 'warning');
      return;
    }
    if (hasErrors) {
      addToast('Fix errors before uploading', 'error');
      return;
    }

    setLoading(true);
    const payload = questionsToPayload(parsedQuestions);

    try {
      const res = await fetch(`${API}/questions/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questions: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        addToast(data.error || 'Upload failed', 'error');
      } else {
        const count = data.created || payload.length;
        addToast(`${count} question${count !== 1 ? 's' : ''} uploaded successfully!`, 'success');
        setContent('');
        fetchQuestions();
      }
    } catch {
      addToast('Network error — is the server running?', 'error');
    } finally {
      setLoading(false);
    }
  }, [parsedQuestions, hasErrors, addToast, fetchQuestions]);

  // Delete a question
  const handleDelete = useCallback(async (id) => {
    try {
      const res = await fetch(`${API}/questions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        addToast('Question deleted', 'success');
        fetchQuestions();
      } else {
        addToast('Failed to delete', 'error');
      }
    } catch {
      addToast('Network error', 'error');
    }
  }, [addToast, fetchQuestions]);

  return (
    <div className="app">
      <Toast toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">
          <span className="title-icon">∑</span>
          LaTeX Question Editor
        </h1>
        <p className="app-subtitle">Write questions using LaTeX tags · Live preview · Bulk upload</p>
      </header>

      {/* Status bar */}
      <div className="status-bar">
        <div className="status-left">
          <span className={`status-indicator ${parsedQuestions.length > 0 ? 'status-ok' : 'status-empty'}`}>
            {parsedQuestions.length} question{parsedQuestions.length !== 1 ? 's' : ''} parsed
          </span>
          {parseErrors.filter(e => e.severity === 'error').length > 0 && (
            <span className="status-indicator status-error">
              {parseErrors.filter(e => e.severity === 'error').length} error{parseErrors.filter(e => e.severity === 'error').length !== 1 ? 's' : ''}
            </span>
          )}
          {parseErrors.filter(e => e.severity === 'warning').length > 0 && (
            <span className="status-indicator status-warn">
              {parseErrors.filter(e => e.severity === 'warning').length} warning{parseErrors.filter(e => e.severity === 'warning').length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="status-right">
          <button
            className="btn btn-preview"
            onClick={handleRenderPreview}
          >
            ▶ Render Preview
          </button>
          <button
            className="btn btn-primary"
            onClick={handleUpload}
            disabled={loading || parsedQuestions.length === 0 || hasErrors}
          >
            {loading ? 'Uploading…' : `Upload ${parsedQuestions.length} Question${parsedQuestions.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>

      {/* Main editor area */}
      <main className="editor-layout editor-layout-split">
        <div className="editor-pane">
          <LatexEditor
            value={content}
            onChange={setContent}
            errors={allEditorErrors}
            placeholder={"Click a template button above to start...\n\nOr write directly:\n\\questionStart\n\\type MCQ\n\\questionText\nYour question here...\n\\questionEnd"}
            minRows={20}
          />
        </div>
        <div className="preview-pane">
          <div className="preview-pane-header">
            Preview
            {previewQuestions.length > 0 && (
              <span className="preview-count">{previewQuestions.length} question{previewQuestions.length !== 1 ? 's' : ''}</span>
            )}
          </div>
          <div className="preview-pane-body">
            <ParsedPreview questions={previewQuestions} errors={previewErrors} />
          </div>
        </div>
      </main>

      {/* Question Bank */}
      <section className="section">
        <h2 className="section-heading">
          Uploaded Questions
          <span className="section-count">{savedQuestions.length}</span>
        </h2>
        <QuestionBank
          questions={savedQuestions}
          onDelete={handleDelete}
          onRefresh={fetchQuestions}
        />
      </section>
    </div>
  );
}

export default App;