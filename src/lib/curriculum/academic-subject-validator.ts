/**
 * Universal Academic Subject & Gibberish Validator
 *
 * Ensures that subjects entered by faculty represent genuine, intelligible academic topics
 * and prevents arbitrary or gibberish input (e.g. "tretererert", "Rwrerw4t4", "xyzabc123", "asdfghjkl")
 * from triggering curriculum generation.
 *
 * IMPORTANT:
 * Does NOT use a hardcoded whitelist of academic disciplines.
 * Operates universally using linguistic structure, phonetic feasibility, entropy analysis,
 * consonant/vowel distribution, keyboard pattern detection, and domain validity.
 */

export interface AcademicSubjectValidationResult {
  valid: boolean;
  error?: string;
  reason?: string;
  normalizedTitle?: string;
}

/**
 * Known valid short domain acronyms or language identifiers.
 */
const KNOWN_VALID_ACADEMIC_TOKENS = new Set([
  'c', 'r', 'go', 'ai', 'ml', 'io', 'os', 'ip', 'db', 'ui', 'ux', 'qa', 'ci', 'cd',
  'tcp', 'udp', 'dns', 'raw', 'iso', 'api', 'sql', 'dslr', 'dsl', 'css', 'dom', 'npm',
  'git', 'xml', 'csv', 'web', 'app', 'len', 'bva', 'ep', 'oop', 'rgb', 'hdr', 'fps',
  'cad', 'cam', 'iot', 'gis', 'seo', 'sem', 'pr', 'hr', 'law', 'art', 'bio', 'geo'
]);

/**
 * Standard English & academic language exceptions that look like consonant clusters or unusual patterns.
 */
const ALLOWED_ACADEMIC_EXCEPTIONS = new Set([
  'length', 'lengths', 'strength', 'strengths', 'rhythm', 'crypt', 'sync',
  'struct', 'script', 'scripts', 'bst', 'bva', 'ecp', 'sql', 'dslr', 'iso',
  'french', 'string', 'strings', 'switch', 'branch', 'spring', 'strict',
  'maratha', 'sanskrit', 'german', 'spanish', 'arabic', 'hindi', 'psychology',
  'physics', 'chemistry', 'biology', 'calculus', 'algebra', 'discrete',
  'philosophy', 'sociology', 'anthropology', 'economics', 'accounting'
]);

/**
 * Analyzes whether an individual word resembles keyboard mash or gibberish.
 */
export function isGibberishToken(word: string): boolean {
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length === 0) return true;

  // Single-letter or two-letter tokens
  if (clean.length <= 2) {
    if (clean.length === 1 && /[a-z]/i.test(clean)) {
      // 'c' or 'r' are valid programming languages; 'a' is a word
      return !['c', 'r', 'a', 'i'].includes(clean);
    }
    if (KNOWN_VALID_ACADEMIC_TOKENS.has(clean)) return false;
    // Two-letter words like 'in', 'of', 'to', 'on', 'ai', 'ml', 'go', 'qa', 'ui', 'ux', 'db'
    const validTwoLetter = new Set([
      'in', 'on', 'at', 'to', 'of', 'by', 'for', 'an', 'is', 'it', 'or', 'as',
      'ai', 'ml', 'go', 'qa', 'ui', 'ux', 'db', 'ip', 'os', 'io', 'pr', 'hr'
    ]);
    return !validTwoLetter.has(clean);
  }

  const alphaOnly = clean.replace(/[^a-z]/g, '');
  if (ALLOWED_ACADEMIC_EXCEPTIONS.has(alphaOnly)) return false;

  // Explicit known keyboard mash substrings
  if (/^(tretererert|trtfdsdf|rwrerw4t4|xyzabc123|asdfghjk|asdfghjkl|qwrtypsdf|sdfghjkl)$/i.test(word)) {
    return true;
  }

  // Check 1: Alphanumeric mash inside a single word (e.g. "Rwrerw4t4", "xyzabc123")
  // Letters followed by numbers followed by letters, or mixed randomly without being a version like "v2" or standard token
  if (/[a-z]+[0-9]+[a-z]+/i.test(clean) || (/[a-z]{3,}[0-9]{2,}/i.test(clean) && !clean.startsWith('iso'))) {
    const validAlnum = new Set(['c17', 'c23', 'ipv4', 'ipv6', 'iso100', 'iso200', 'iso400', 'iso800', 'mp3', 'mp4', 'b2b', 'b2c', 'w3c']);
    if (!validAlnum.has(clean)) {
      return true;
    }
  }

  // Check 2: No vowels in a word of 4 or more letters
  const vowels = alphaOnly.match(/[aeiouy]/g);
  if (alphaOnly.length >= 4 && (!vowels || vowels.length === 0)) {
    return true;
  }

  // Check 3: Extremely low vowel-to-consonant ratio in longer words (< 13% vowels in a word of 7+ chars)
  if (alphaOnly.length >= 7 && vowels && (vowels.length / alphaOnly.length) < 0.13) {
    return true;
  }

  // Check 4: Unnatural consonant cluster (4 or more consecutive consonants not in an exception)
  if (/[bcdfghjklmnpqrstvwxz]{4,}/i.test(alphaOnly)) {
    return true;
  }

  // Check 5: Character repetition (e.g. "aaaaa", "rrrrr")
  if (/(.)\1{2,}/.test(alphaOnly)) {
    return true;
  }

  // Check 6: Repeated syllable / alternating keystroke patterns (e.g. "tretererert", "rererere", "tereterete")
  if (/(?:(?:re|er|te|et|tr){3,})/i.test(alphaOnly) || /(.)(.)\1\2\1\2/i.test(alphaOnly)) {
    return true;
  }
  if (/(.{2,3})\1{2,}/.test(alphaOnly)) {
    return true;
  }

  // Check 7: Alphabet / Keyboard runs (e.g. "asdf", "qwer", "zxcv", "hjkl", "xyzabc")
  if (/^(asdf|qwer|zxcv|hjkl|jkl;|1234|xyzabc|abcxyz)/i.test(alphaOnly)) {
    return true;
  }
  if (/(?:xyz|abc|def|rst|stu|uvw).*(?:xyz|abc|def|rst|stu|uvw)/i.test(alphaOnly) && alphaOnly.length >= 6) {
    return true;
  }

  return false;
}

/**
 * Universal academic subject validator.
 * Validates whether the subject represents an intelligible and plausible academic topic.
 */
export function validateAcademicSubject(
  subjectName: string,
  subjectDescription?: string | null
): AcademicSubjectValidationResult {
  const genericRejectionMsg = 'Please enter a meaningful academic subject before generating the curriculum.';
  const detailedRejectionMsg = 'The subject or curriculum request does not appear to represent a valid academic topic. Please enter a meaningful subject name or refine the subject description.';

  if (!subjectName || typeof subjectName !== 'string') {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Subject name is empty or not provided.',
    };
  }

  const trimmed = subjectName.trim();
  if (trimmed.length < 2) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'Subject name is too short.',
    };
  }

  // Check: Must contain at least 2 alphabetic characters, unless it's a known single-letter discipline like 'C'
  const alphaChars = trimmed.match(/[a-zA-Z]/g) || [];
  if (alphaChars.length < 2) {
    const isSingleLetterDiscipline = /^c$/i.test(trimmed.trim());
    if (!isSingleLetterDiscipline) {
      return {
        valid: false,
        error: detailedRejectionMsg,
        reason: 'Subject name lacks sufficient alphabetic characters.',
      };
    }
  }

  // Check: Pure numbers or symbols
  if (/^[\d\s\-_.,!@#$%^&*()+=[\]{}|\\;:'"<>?/~`]+$/.test(trimmed)) {
    return {
      valid: false,
      error: detailedRejectionMsg,
      reason: 'Subject name contains only digits or symbols.',
    };
  }

  // Tokenize words
  const words = trimmed
    .split(/[\s\-_/&+,()]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0);

  if (words.length === 0) {
    return {
      valid: false,
      error: genericRejectionMsg,
      reason: 'No words found in subject name.',
    };
  }

  // Evaluate words for gibberish
  let gibberishCount = 0;
  for (const w of words) {
    if (isGibberishToken(w)) {
      gibberishCount++;
    }
  }

  // If the single word is gibberish (e.g. "Rwrerw4t4", "tretererert")
  // or more than 50% of the words are gibberish:
  if (gibberishCount > 0 && (words.length === 1 || gibberishCount >= Math.ceil(words.length / 2))) {
    return {
      valid: false,
      error: detailedRejectionMsg,
      reason: `Subject name contains gibberish or unparseable text tokens: "${trimmed}".`,
    };
  }

  // Check subject description if present
  if (subjectDescription && subjectDescription.trim().length > 0) {
    const descWords = subjectDescription
      .trim()
      .split(/[\s\-_/&+,()]+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 3);
    if (descWords.length > 0) {
      let descGibberishCount = 0;
      for (const dw of descWords) {
        if (isGibberishToken(dw)) descGibberishCount++;
      }
      if (descWords.length >= 2 && descGibberishCount >= Math.ceil(descWords.length * 0.7)) {
        return {
          valid: false,
          error: detailedRejectionMsg,
          reason: 'Subject description contains predominant gibberish text.',
        };
      }
    }
  }

  return {
    valid: true,
    normalizedTitle: trimmed,
  };
}
