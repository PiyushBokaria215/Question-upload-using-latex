/**
 * Question Parser — parses custom LaTeX tag format into question objects.
 *
 * Supported format:
 *
 *   \questionStart
 *   \type MCQ
 *   \examId 1
 *   \subjectId 101
 *   \topicId 201
 *   \chapterId 301
 *
 *   \questionText
 *   What is $\frac{d}{dx}(x^2)$?
 *
 *   \optionA $2x$
 *   \optionB $x^2$
 *   \optionC $2x^2$
 *   \optionD $x$
 *
 *   \correctAnswer A
 *
 *   \solution
 *   Detailed solution here...
 *
 *   \hint
 *   Hint text here...
 *   \questionEnd
 *
 * Tags that consume the rest of the line: \type, \examId, \subjectId, \topicId,
 *   \chapterId, \optionA, \optionB, \optionC, \optionD, \correctAnswer
 *
 * Tags that consume all lines until the next known tag: \questionText, \solution, \hint
 */

// All recognized tags
const KNOWN_TAGS = [
  'questionStart', 'questionEnd',
  'type', 'examId', 'subjectId', 'topicId', 'chapterId',
  'questionText',
  'optionA', 'optionB', 'optionC', 'optionD',
  'correctAnswer',
  'solution', 'hint',
  'videoUrl', 'videoSource', 'hasImages'
];

// Tags whose value is everything until the next tag (multi-line)
const MULTILINE_TAGS = new Set(['questionText', 'solution', 'hint']);

// Tags whose value is the rest of the line (single-line)
const INLINE_TAGS = new Set([
  'type', 'examId', 'subjectId', 'topicId', 'chapterId',
  'optionA', 'optionB', 'optionC', 'optionD',
  'correctAnswer', 'videoUrl', 'videoSource', 'hasImages'
]);

const TAG_REGEX = /^\\(questionStart|questionEnd|type|examId|subjectId|topicId|chapterId|questionText|optionA|optionB|optionC|optionD|correctAnswer|solution|hint|videoUrl|videoSource|hasImages)\b/;

/**
 * Parse the editor content into an array of question objects.
 * Returns { questions: [...], errors: [...] }
 */
export function parseQuestions(content) {
  const errors = [];
  const questions = [];

  if (!content || !content.trim()) {
    return { questions, errors };
  }

  const lines = content.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    // Skip empty lines and non-tag lines outside of question blocks
    if (!line || !TAG_REGEX.test(line)) {
      if (line && !line.startsWith('%')) {
        // non-empty, non-comment line outside a question block
        errors.push({
          line: i + 1,
          message: `Unexpected content outside \\questionStart block: "${line.slice(0, 40)}..."`,
          severity: 'warning'
        });
      }
      i++;
      continue;
    }

    // Found \questionStart
    if (line === '\\questionStart') {
      const result = parseOneQuestion(lines, i, errors);
      if (result.question) {
        questions.push(result.question);
      }
      i = result.nextLine;
    } else {
      errors.push({
        line: i + 1,
        message: `Tag \\${line.slice(1).split(/\s/)[0]} found outside \\questionStart block`,
        severity: 'error'
      });
      i++;
    }
  }

  return { questions, errors };
}

/**
 * Parse one question starting at line index `startIdx`.
 */
function parseOneQuestion(lines, startIdx, errors) {
  const questionStartLine = startIdx + 1; // 1-indexed for error display
  const q = {
    _startLine: questionStartLine,
    type: null,
    examId: null,
    subjectId: null,
    topicId: null,
    chapterId: null,
    questionText: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctAnswer: '',
    solution: '',
    hint: '',
    videoUrl: '',
    videoSource: '',
    hasImages: false,
  };

  let i = startIdx + 1; // skip the \questionStart line
  let foundEnd = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // Skip empty lines
    if (!trimmed || trimmed.startsWith('%')) {
      i++;
      continue;
    }

    // Check for \questionEnd
    if (trimmed === '\\questionEnd') {
      foundEnd = true;
      i++;
      break;
    }

    // Check for \questionStart (nested — error)
    if (trimmed === '\\questionStart') {
      errors.push({
        line: i + 1,
        message: 'Nested \\questionStart — did you forget \\questionEnd?',
        severity: 'error'
      });
      // Don't consume it, let the outer loop handle it
      break;
    }

    const tagMatch = trimmed.match(TAG_REGEX);
    if (!tagMatch) {
      // Non-tag line inside a question block but not after a multiline tag
      errors.push({
        line: i + 1,
        message: `Unexpected content: "${trimmed.slice(0, 40)}" — use a tag like \\questionText before content`,
        severity: 'warning'
      });
      i++;
      continue;
    }

    const tagName = tagMatch[1];

    if (INLINE_TAGS.has(tagName)) {
      // Value is the rest of the line after the tag
      const value = trimmed.slice(tagMatch[0].length).trim();
      setField(q, tagName, value);
      i++;
    } else if (MULTILINE_TAGS.has(tagName)) {
      // Collect lines until next known tag or \questionEnd
      i++;
      const contentLines = [];
      while (i < lines.length) {
        const nextLine = lines[i].trim();
        if (TAG_REGEX.test(nextLine) || nextLine === '\\questionEnd' || nextLine === '\\questionStart') {
          break;
        }
        contentLines.push(lines[i]); // preserve original indentation
        i++;
      }
      // Trim leading/trailing empty lines
      while (contentLines.length > 0 && !contentLines[0].trim()) contentLines.shift();
      while (contentLines.length > 0 && !contentLines[contentLines.length - 1].trim()) contentLines.pop();
      setField(q, tagName, contentLines.join('\n'));
    } else {
      i++;
    }
  }

  if (!foundEnd) {
    errors.push({
      line: questionStartLine,
      message: 'Missing \\questionEnd for this question block',
      severity: 'error'
    });
  }

  // Validate required fields
  if (!q.questionText.trim()) {
    errors.push({
      line: questionStartLine,
      message: 'Missing \\questionText — every question needs content',
      severity: 'error'
    });
  }
  if (!q.type) {
    errors.push({
      line: questionStartLine,
      message: 'Missing \\type — specify MCQ, MSQ, NAT, or CTQ',
      severity: 'error'
    });
  } else if (!['MCQ', 'MSQ', 'NAT', 'CTQ'].includes(q.type.toUpperCase())) {
    errors.push({
      line: questionStartLine,
      message: `Invalid \\type "${q.type}" — must be MCQ, MSQ, NAT, or CTQ`,
      severity: 'error'
    });
  } else {
    q.type = q.type.toUpperCase();
  }
  if (!q.correctAnswer.trim()) {
    errors.push({
      line: questionStartLine,
      message: 'Missing \\correctAnswer',
      severity: 'error'
    });
  }
  if ((q.type === 'MCQ' || q.type === 'MSQ') && !q.optionA && !q.optionB) {
    errors.push({
      line: questionStartLine,
      message: 'MCQ/MSQ questions need at least \\optionA and \\optionB',
      severity: 'warning'
    });
  }

  return { question: q.questionText.trim() ? q : null, nextLine: i };
}

function setField(q, tagName, value) {
  switch (tagName) {
    case 'type': q.type = value; break;
    case 'examId': q.examId = value ? parseInt(value) || null : null; break;
    case 'subjectId': q.subjectId = value ? parseInt(value) || null : null; break;
    case 'topicId': q.topicId = value ? parseInt(value) || null : null; break;
    case 'chapterId': q.chapterId = value ? parseInt(value) || null : null; break;
    case 'questionText': q.questionText = value; break;
    case 'optionA': q.optionA = value; break;
    case 'optionB': q.optionB = value; break;
    case 'optionC': q.optionC = value; break;
    case 'optionD': q.optionD = value; break;
    case 'correctAnswer': q.correctAnswer = value; break;
    case 'solution': q.solution = value; break;
    case 'hint': q.hint = value; break;
    case 'videoUrl': q.videoUrl = value; break;
    case 'videoSource': q.videoSource = value; break;
    case 'hasImages': q.hasImages = value === 'true' || value === '1'; break;
  }
}

/**
 * Convert parsed questions to API payload format.
 */
export function questionsToPayload(parsedQuestions) {
  return parsedQuestions.map(q => ({
    question_type: q.type,
    exam_id: q.examId,
    subject_id: q.subjectId,
    topic_id: q.topicId,
    chapter_id: q.chapterId,
    question_text: q.questionText,
    option_a: q.optionA || null,
    option_b: q.optionB || null,
    option_c: q.optionC || null,
    option_d: q.optionD || null,
    correct_answer: q.correctAnswer,
    solution_text: q.solution || null,
    hint_text: q.hint || null,
    has_images: q.hasImages,
    video_solution_url: q.videoUrl || null,
    video_source: q.videoSource || null,
  }));
}

/**
 * Generate a template for a new question.
 */
export function getQuestionTemplate(type = 'MCQ') {
  if (type === 'MCQ' || type === 'MSQ') {
    return `\\questionStart
\\type ${type}
\\examId 
\\subjectId 
\\topicId 
\\chapterId 

\\questionText
Enter your question here with $\\LaTeX$ support...

\\optionA 
\\optionB 
\\optionC 
\\optionD 

\\correctAnswer 

\\solution
Enter detailed solution here...

\\hint
Enter hint here...
\\questionEnd`;
  }
  return `\\questionStart
\\type ${type}
\\examId 
\\subjectId 
\\topicId 
\\chapterId 

\\questionText
Enter your question here with $\\LaTeX$ support...

\\correctAnswer 

\\solution
Enter detailed solution here...

\\hint
Enter hint here...
\\questionEnd`;
}
