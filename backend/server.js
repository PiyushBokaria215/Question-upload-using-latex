const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ─── In-Memory Database ─────────────────────────────────────────────
let questions = [];
let nextId = 1;

// ─── LaTeX Validation Helper ────────────────────────────────────────
function validateLatex(content) {
  const errors = [];
  if (!content || content.trim() === '') return errors;

  // Check brace matching
  const braceStack = [];
  const lines = content.split('\n');
  lines.forEach((line, lineIdx) => {
    for (let col = 0; col < line.length; col++) {
      const ch = line[col];
      if (ch === '\\') { col++; continue; } // skip escaped chars
      if (ch === '{') braceStack.push({ line: lineIdx + 1, col: col + 1 });
      if (ch === '}') {
        if (braceStack.length === 0) {
          errors.push({ line: lineIdx + 1, column: col + 1, message: 'Unmatched closing brace }', severity: 'error' });
        } else {
          braceStack.pop();
        }
      }
    }
  });
  braceStack.forEach(b => {
    errors.push({ line: b.line, column: b.col, message: 'Unmatched opening brace {', severity: 'error' });
  });

  // Check environment matching
  const envRegex = /\\(begin|end)\{([^}]+)\}/g;
  const envStack = [];
  let match;
  lines.forEach((line, lineIdx) => {
    envRegex.lastIndex = 0;
    while ((match = envRegex.exec(line)) !== null) {
      if (match[1] === 'begin') {
        envStack.push({ name: match[2], line: lineIdx + 1 });
      } else {
        if (envStack.length === 0 || envStack[envStack.length - 1].name !== match[2]) {
          errors.push({ line: lineIdx + 1, column: match.index + 1, message: `Unmatched \\end{${match[2]}}`, severity: 'error' });
        } else {
          envStack.pop();
        }
      }
    }
  });
  envStack.forEach(e => {
    errors.push({ line: e.line, column: 1, message: `Unclosed environment \\begin{${e.name}}`, severity: 'error' });
  });

  // Check math delimiter matching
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
    errors.push({ line: inlineStart.line, column: inlineStart.col, message: 'Unclosed inline math delimiter $', severity: 'error' });
  }
  if (inBlock && blockStart) {
    errors.push({ line: blockStart.line, column: blockStart.col, message: 'Unclosed block math delimiter $$', severity: 'error' });
  }

  return errors;
}

// ─── Routes ─────────────────────────────────────────────────────────

// Validate LaTeX content (without saving)
app.post('/api/validate', (req, res) => {
  const { content } = req.body;
  if (typeof content !== 'string') {
    return res.status(400).json({ error: 'Content must be a string' });
  }
  const errors = validateLatex(content);
  res.json({ valid: errors.length === 0, errors });
});

// Create a question
app.post('/api/questions', (req, res) => {
  const {
    exam_id, subject_id, topic_id, chapter_id,
    question_type, question_text,
    option_a, option_b, option_c, option_d,
    correct_answer, solution_text, hint_text,
    has_images, video_solution_url, video_source,
    uploaded_by
  } = req.body;

  // Validation
  const validationErrors = [];

  if (!question_type || !['MCQ', 'MSQ', 'NAT', 'CTQ'].includes(question_type)) {
    validationErrors.push('question_type must be one of: MCQ, MSQ, NAT, CTQ');
  }
  if (!question_text || question_text.trim() === '') {
    validationErrors.push('question_text is required');
  }
  if ((question_type === 'MCQ' || question_type === 'MSQ') && (!option_a || !option_b)) {
    validationErrors.push('MCQ/MSQ questions require at least option_a and option_b');
  }
  if (!correct_answer || correct_answer.trim() === '') {
    validationErrors.push('correct_answer is required');
  }
  if (video_solution_url && video_source && !['youtube', 'vimeo', 'google_drive'].includes(video_source)) {
    validationErrors.push('video_source must be one of: youtube, vimeo, google_drive');
  }

  // Validate LaTeX in question_text
  const latexErrors = validateLatex(question_text || '');
  if (latexErrors.length > 0) {
    validationErrors.push(`LaTeX errors in question_text: ${latexErrors.map(e => `Line ${e.line}: ${e.message}`).join('; ')}`);
  }

  if (validationErrors.length > 0) {
    return res.status(400).json({ error: 'Validation failed', details: validationErrors });
  }

  const now = new Date().toISOString();
  const question = {
    question_id: nextId++,
    exam_id: exam_id || null,
    subject_id: subject_id || null,
    topic_id: topic_id || null,
    chapter_id: chapter_id || null,
    question_type,
    question_text,
    option_a: option_a || null,
    option_b: option_b || null,
    option_c: option_c || null,
    option_d: option_d || null,
    correct_answer,
    solution_text: solution_text || null,
    hint_text: hint_text || null,
    has_images: has_images ? 1 : 0,
    video_solution_url: video_solution_url || null,
    video_source: video_source || null,
    bulk_upload_id: null,
    upload_method: 'individual',
    validation_status: 'pending',
    validated_by: null,
    validated_at: null,
    is_deleted: 0,
    uploaded_by: uploaded_by || crypto.randomUUID(),
    created_at: now,
    updated_at: now
  };

  questions.push(question);
  res.status(201).json({ message: 'Question created successfully', question });
});

// List all questions (non-deleted)
app.get('/api/questions', (req, res) => {
  const active = questions.filter(q => !q.is_deleted);
  res.json({ questions: active, total: active.length });
});

// Get single question
app.get('/api/questions/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const question = questions.find(q => q.question_id === id && !q.is_deleted);
  if (!question) return res.status(404).json({ error: 'Question not found' });
  res.json({ question });
});

// Soft delete a question
app.delete('/api/questions/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const question = questions.find(q => q.question_id === id && !q.is_deleted);
  if (!question) return res.status(404).json({ error: 'Question not found' });
  question.is_deleted = 1;
  question.updated_at = new Date().toISOString();
  res.json({ message: 'Question deleted successfully' });
});

// Update validation status
app.patch('/api/questions/:id/validate', (req, res) => {
  const id = parseInt(req.params.id);
  const { validation_status, validated_by } = req.body;
  if (!['pending', 'approved', 'rejected'].includes(validation_status)) {
    return res.status(400).json({ error: 'Invalid validation_status' });
  }
  const question = questions.find(q => q.question_id === id && !q.is_deleted);
  if (!question) return res.status(404).json({ error: 'Question not found' });
  question.validation_status = validation_status;
  question.validated_by = validated_by || null;
  question.validated_at = new Date().toISOString();
  question.updated_at = new Date().toISOString();
  res.json({ message: 'Validation status updated', question });
});

// Bulk upload questions
app.post('/api/questions/bulk', (req, res) => {
  const { questions: questionList } = req.body;
  if (!Array.isArray(questionList) || questionList.length === 0) {
    return res.status(400).json({ error: 'Provide a non-empty array of questions' });
  }

  const created = [];
  const errors = [];
  const now = new Date().toISOString();
  const bulkId = nextId;

  questionList.forEach((q, idx) => {
    const errs = [];
    if (!q.question_type || !['MCQ', 'MSQ', 'NAT', 'CTQ'].includes(q.question_type)) {
      errs.push('question_type must be MCQ, MSQ, NAT, or CTQ');
    }
    if (!q.question_text || !q.question_text.trim()) {
      errs.push('question_text is required');
    }
    if (!q.correct_answer || !q.correct_answer.trim()) {
      errs.push('correct_answer is required');
    }

    if (errs.length > 0) {
      errors.push({ index: idx, errors: errs });
      return;
    }

    const question = {
      question_id: nextId++,
      exam_id: q.exam_id || null,
      subject_id: q.subject_id || null,
      topic_id: q.topic_id || null,
      chapter_id: q.chapter_id || null,
      question_type: q.question_type,
      question_text: q.question_text,
      option_a: q.option_a || null,
      option_b: q.option_b || null,
      option_c: q.option_c || null,
      option_d: q.option_d || null,
      correct_answer: q.correct_answer,
      solution_text: q.solution_text || null,
      hint_text: q.hint_text || null,
      has_images: q.has_images ? 1 : 0,
      video_solution_url: q.video_solution_url || null,
      video_source: q.video_source || null,
      bulk_upload_id: bulkId,
      upload_method: 'bulk',
      validation_status: 'pending',
      validated_by: null,
      validated_at: null,
      is_deleted: 0,
      uploaded_by: q.uploaded_by || crypto.randomUUID(),
      created_at: now,
      updated_at: now
    };

    questions.push(question);
    created.push(question);
  });

  if (errors.length > 0 && created.length === 0) {
    return res.status(400).json({ error: 'All questions failed validation', details: errors });
  }

  res.status(201).json({
    message: `${created.length} question(s) created successfully`,
    created: created.length,
    failed: errors.length,
    errors: errors.length > 0 ? errors : undefined,
    questions: created
  });
});

app.listen(5000, () => console.log('Server running on http://localhost:5000'));
