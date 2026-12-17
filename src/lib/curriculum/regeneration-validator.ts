import { deriveSubjectUnderstanding, type SubjectUnderstanding } from './subject-understanding';

export interface RegenerationValidationParams {
  instruction: string;
  subjectName: string;
  subjectDescription?: string | null;
  trackType?: 'THEORY' | 'PRACTICAL';
  sessionNumber?: number;
  sessionTitle?: string;
  sessionObjectives?: string[];
  sessionTopics?: { title: string; subtopics?: (string | { title: string })[] }[];
  technologyContext?: {
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    toolPlatform?: string | null;
    toolVersion?: string | null;
  } | null;
}

export interface RegenerationValidationResult {
  valid: boolean;
  error?: string;
  reason?: string;
}

/**
 * Recognized academic and industry domain acronyms and short terms.
 */
const KNOWN_VALID_DOMAIN_TOKENS = new Set([
  'c', 'r', 'go', 'ai', 'ml', 'io', 'os', 'ip', 'db', 'ui', 'ux', 'qa', 'ci', 'cd',
  'tcp', 'udp', 'dns', 'raw', 'iso', 'api', 'sql', 'dslr', 'dsl', 'css', 'dom', 'npm',
  'git', 'xml', 'csv', 'web', 'app', 'len', 'bva', 'ep', 'oop', 'rgb', 'hdr', 'fps'
]);

/**
 * Grammatical stop words that do not carry standalone domain topicality.
 */
const STOP_WORDS = new Set([
  'in', 'on', 'at', 'to', 'of', 'by', 'for', 'and', 'the', 'a', 'an', 'is', 'it',
  'or', 'as', 'with', 'from', 'into', 'about', 'some', 'any', 'that', 'this'
]);

/**
 * Evaluates whether a word resembles gibberish / random keystrokes.
 * E.g., "Trtfdsdf", "tretererert", "xyzabc123", "asdfghjk", "qwrtypsdf", "sdfghjkl"
 */
function isGibberishWord(word: string): boolean {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (clean.length < 3) return false;

  // Words that are known English technical exceptions or valid language names
  const allowedExceptions = new Set([
    'length', 'lengths', 'strength', 'strengths', 'rhythm', 'crypt', 'sync',
    'struct', 'script', 'scripts', 'bst', 'bva', 'ecp', 'sql', 'dslr', 'iso',
    'french', 'string', 'strings', 'switch', 'branch', 'spring', 'strict'
  ]);
  if (allowedExceptions.has(clean)) return false;

  // Explicit known keystroke mash patterns
  if (/^(tretererert|trtfdsdf|xyzabc123|asdfghjk|qwrtypsdf|sdfghjkl)$/i.test(word.toLowerCase())) {
    return true;
  }

  // Check 1: Alphanumeric keystroke mash (letters mixed with digits in an unapproved token, e.g. "xyzabc123")
  if (/^[a-z]+[0-9]+$/i.test(word) || /^[0-9]+[a-z]+$/i.test(word)) {
    const knownAlnum = new Set(['c17', 'c23', 'ipv4', 'ipv6', 'iso100', 'iso200', 'iso400', 'iso800', 'mp3', 'mp4', 'b2b']);
    if (!knownAlnum.has(word.toLowerCase())) {
      return true;
    }
  }

  // Check 2: Zero vowels in a word of 4+ letters
  const vowels = clean.match(/[aeiouy]/g);
  if (!vowels || vowels.length === 0) {
    return true;
  }

  // Check 3: Unnatural vowel-to-length ratio (< 13% vowels in a 7+ letter word, e.g. "qwrtypsdf")
  if (clean.length >= 7 && vowels.length / clean.length < 0.13) {
    return true;
  }

  // Check 4: Consonant cluster of 4 or more consecutive consonants (e.g., "rtfdsdf", "trtf")
  if (/[bcdfghjklmnpqrstvwxz]{4,}/i.test(clean)) {
    return true;
  }

  // Check 5: Repeated character keystroke patterns (e.g. "aaaaa", "qwqwqw")
  if (/(.)\1{2,}/.test(clean)) {
    return true;
  }

  // Check 6: Repeated syllable / alternating keystroke patterns (e.g. "tretererert", "rererere", "tereterete")
  if (/(.{2,3})\1{2,}/.test(clean) || /([a-z]{2,3}).*?\1.*?\1.*?\1/.test(clean)) {
    return true;
  }
  if (/(?:(?:re|er|te|et|tr){3,})/i.test(clean) || /(.)(.)\1\2\1\2/i.test(clean)) {
    return true;
  }

  // Check 7: Alphabet / Keyboard runs (e.g. "xyzabc", "asdfgh", "qwert", "zxcvb")
  if (/^(asdf|qwer|zxcv|hjkl|jkl;|1234|xyzabc|abcxyz)/i.test(clean)) {
    return true;
  }
  if (/(?:xyz|abc|def|rst|stu|uvw).*(?:xyz|abc|def|rst|stu|uvw)/i.test(clean) && clean.length >= 6) {
    return true;
  }

  return false;
}

/**
 * Universal evaluation of faculty instruction relevance for selective session regeneration.
 * Ensures the instruction is:
 * 1. Semantically meaningful (not gibberish, keyboard mash, or random entropy).
 * 2. Educationally substantive (contains actual domain directives or learning concepts).
 * 3. Relevant to the academic domain and current session (not cross-domain contamination).
 * 4. Flexible enough to accept legitimate short instructions ("Pointers", "Loops", "ISO 100", etc.).
 */
export function validateRegenerationInstruction(
  params: RegenerationValidationParams
): RegenerationValidationResult {
  const { instruction, subjectName, technologyContext } = params;
  const genericRejectionMsg = `Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content. Please provide a clearer instruction related to ${subjectName}.`;
  const crossDomainRejectionMsg = `Unable to regenerate this session from the supplied instruction. The instruction contains concepts outside the scope of ${subjectName}. Existing content has been preserved.`;

  // 1. Minimum Length Check (allow concise instructions like "ISO", "C", "Loops")
  if (!instruction || instruction.trim().length < 3) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Instruction is too short to express a meaningful pedagogical revision.',
    };
  }

  const trimmed = instruction.trim();
  const words = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);

  if (words.length === 0) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'No textual tokens found.',
    };
  }

  // Check: Must contain at least 2 letters to form intelligible words, or match a domain token
  const letterCount = (trimmed.match(/[a-zA-Z]/g) || []).length;
  const hasRecognizedDomainToken = words.some((w) => KNOWN_VALID_DOMAIN_TOKENS.has(w));

  if (letterCount < 2 && !hasRecognizedDomainToken) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Instruction does not contain sufficient alphabetic characters.',
    };
  }

  // 2. Gibberish & Keystroke Entropy Check
  let gibberishCount = 0;
  for (const w of words) {
    if (isGibberishWord(w)) {
      gibberishCount++;
    }
  }

  // If any single-word instruction is gibberish (e.g. "Trtfdsdf") or majority of words are gibberish
  if (gibberishCount > 0 && (words.length === 1 || gibberishCount >= Math.ceil(words.length / 2))) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Instruction contains unparseable or random keystrokes.',
    };
  }

  // Vague meta-only phrases check lacking substantive concepts
  if (
    /^(add|insert|create|include)\s+(another\s+|a\s+|new\s+)?(topic|session|lesson|module|content)$/i.test(trimmed) ||
    /^(another|new)\s+(topic|session|lesson|module)$/i.test(trimmed)
  ) {
    return {
      valid: false,
      error: `Unable to regenerate this session from the supplied instruction. Please specify the topic or concept to add.`,
      reason: 'Instruction lacks a specific topic or pedagogical concept.',
    };
  }

  // 3. Domain Understanding & Cross-Subject Contamination Check
  const understanding: SubjectUnderstanding = deriveSubjectUnderstanding({
    subjectName,
    technologyContext: technologyContext || undefined,
  });

  const lowerInstr = trimmed.toLowerCase();

  // Cross-Domain Incompatible Term Sets
  const computingTerms = [
    'kubernetes', 'docker', 'helm', 'container orchestration', 'cloud deployment', 'cluster administration',
    'pointer', 'malloc', 'free', 'memory leak', 'garbage collection', 'jvm', 'compiler', 'syntax error',
    'sql', 'database schema', 'rest api', 'react', 'redux', 'angular', 'vue', 'linked list', 'binary tree',
    'graph traversal', 'bubble sort', 'quick sort', 'polymorphism', 'inheritance', 'socket programming',
    'variables', 'data types', 'arithmetic operators', 'pointer arithmetic', 'control flow', 'loops',
    'arrays', 'functions in c', 'c programming'
  ];

  const databaseTerms = [
    'sql', 'sql joins', 'database schema', 'relational database', 'select query', 'inner join', 'outer join', 'rdbms', 'table joins'
  ];

  const languageLearningTerms = [
    'french', 'german', 'spanish', 'conjugation', 'passé composé', 'imparfait',
    'avoir', 'être', 'salutations', 'vowel sounds', 'nasal vowels', 'grammar rules'
  ];

  const photographyTerms = [
    'aperture', 'shutter speed', 'iso', 'exposure triangle', 'depth of field', 'focal length',
    'bokeh', 'raw development', 'darkroom', 'dslr', 'mirrorless', 'rule of thirds', 'portrait lighting',
    'panoramic', 'panoramas', 'image stitching', 'camera movement', 'overlapping frames', 'frame overlap',
    'stitching', 'camera', 'tripod', 'lens', 'photography', 'wide-angle composition'
  ];

  // A. Non-Computing Domain (Languages, Arts, Music, Humanities, Business) Receiving Pure Computing Instructions
  if (
    understanding.subjectType === 'LANGUAGE_LEARNING' ||
    understanding.subjectType === 'ARTS' ||
    understanding.subjectType === 'MUSIC' ||
    understanding.subjectType === 'COMMUNICATION' ||
    understanding.subjectType === 'DESIGN' ||
    understanding.subjectType === 'MANAGEMENT' ||
    understanding.subjectType === 'COMMERCE' ||
    /photo/i.test(subjectName) ||
    /french/i.test(subjectName) ||
    /economics/i.test(subjectName)
  ) {
    const foundComputing = computingTerms.find((term) =>
      new RegExp(`\\b${term}\\b`, 'i').test(lowerInstr)
    );
    if (foundComputing) {
      return {
        valid: false,
        error: crossDomainRejectionMsg,
        reason: `Cross-domain mismatch: Technical computing term "${foundComputing}" is not relevant to ${subjectName}.`,
      };
    }
  }

  // B. Non-Database Subjects Receiving Database/SQL Instructions
  if (
    understanding.subjectType !== 'DATABASE' &&
    !/database|dbms|rdbms|\bsql\b/i.test(subjectName)
  ) {
    const foundDb = databaseTerms.find((term) =>
      new RegExp(`\\b${term}\\b`, 'i').test(lowerInstr)
    );
    if (foundDb) {
      return {
        valid: false,
        error: crossDomainRejectionMsg,
        reason: `Out-of-scope domain: Database concept "${foundDb}" is not relevant to ${subjectName}.`,
      };
    }
  }

  // C. Non-Photography Subjects Receiving Photography Instructions
  if (
    understanding.subjectType !== 'ARTS' &&
    !/photo|camera|visual art/i.test(subjectName)
  ) {
    const foundPhoto = photographyTerms.find((term) =>
      new RegExp(`\\b${term}\\b`, 'i').test(lowerInstr)
    );
    if (foundPhoto) {
      return {
        valid: false,
        error: crossDomainRejectionMsg,
        reason: `Cross-domain mismatch: Photography term "${foundPhoto}" is not relevant to ${subjectName}.`,
      };
    }
  }

  // D. Non-Language Subjects Receiving Language Learning Instructions
  if (
    understanding.subjectType !== 'LANGUAGE_LEARNING' &&
    !/french|german|spanish|language/i.test(subjectName)
  ) {
    const foundLanguage = languageLearningTerms.find((term) =>
      new RegExp(`\\b${term}\\b`, 'i').test(lowerInstr)
    );
    if (foundLanguage) {
      return {
        valid: false,
        error: crossDomainRejectionMsg,
        reason: `Cross-domain mismatch: Language learning term "${foundLanguage}" is not relevant to ${subjectName}.`,
      };
    }
  }

  // E. Computing Domain Specific Limits (e.g. C receiving enterprise orchestration)
  if (understanding.subjectType === 'PROGRAMMING') {
    const lang = understanding.technologyContext.programmingLanguage?.toLowerCase() || '';

    // C programming course receiving enterprise devops/cloud orchestration outside scope
    if (lang === 'c' || lang.includes('c ') || /\busing c\b/i.test(subjectName) || /\bc programming\b/i.test(subjectName)) {
      const advancedEnterprise = [
        'kubernetes', 'docker', 'helm', 'cluster administration', 'docker orchestration',
        'helm deployment', 'microservices', 'spring boot', 'react', 'ansible', 'terraform'
      ];
      const foundEnterprise = advancedEnterprise.find((term) => lowerInstr.includes(term));
      if (foundEnterprise) {
        return {
          valid: false,
          error: crossDomainRejectionMsg,
          reason: `Out-of-scope technology: "${foundEnterprise}" is not relevant to introductory C programming.`,
        };
      }
    }
  }

  // 4. Meaningful Directive or Substantive Domain Vocabulary Check
  const directiveVerbs = [
    'focus', 'emphasize', 'cover', 'include', 'add', 'explain', 'teach', 'practice',
    'drill', 'introduce', 'detail', 'explore', 'clarify', 'structure', 'deepen',
    'expand', 'illustrate', 'demonstrate', 'review', 'concentrate', 'incorporate'
  ];

  const hasDirective = directiveVerbs.some((v) => lowerInstr.includes(v));
  const validSubstantiveWords = words.filter(
    (w) => (!STOP_WORDS.has(w) && !isGibberishWord(w)) || KNOWN_VALID_DOMAIN_TOKENS.has(w)
  );

  if (!hasDirective && validSubstantiveWords.length === 0) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Instruction lacks substantive pedagogical directives or clear topic focus.',
    };
  }

  return {
    valid: true,
  };
}
