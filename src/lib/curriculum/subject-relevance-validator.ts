import type { StructuredCurriculumTree, QualityFinding } from './types';
import { analyzeSubjectDomain } from './domain-analyzer';
import { validateDomainRelevance } from './domain-relevance-validator';

export interface SubjectRelevanceValidationInput {
  subjectName: string;
  subjectDescription?: string | null;
  trackType: 'THEORY' | 'PRACTICAL';
  technologyContext?: {
    assessmentType?: 'PROGRAMMING' | 'NON_PROGRAMMING' | 'MIXED' | null;
    toolPlatform?: string | null;
    toolVersion?: string | null;
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    frameworkLibrary?: string | null;
    runtimeCompiler?: string | null;
    devEnvironment?: string | null;
    environmentRequirements?: string | null;
  } | null;
}

export interface SubjectRelevanceValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  findings: QualityFinding[];
}

// C-specific keywords that must NEVER appear in Java or Python or non-C courses
const C_CONTAMINATION_TERMS = [
  'malloc',
  'free()',
  'calloc',
  'realloc',
  'pointer arithmetic',
  'dereferenc',
  '#include',
  '<stdio.h>',
  '<stdlib.h>',
  'printf()',
  'scanf()',
  'fprintf(',
  'fscanf(',
  'fopen(',
  'fclose(',
  'file stream i/o',
  'file pointer',
  'dangling pointer',
  'null terminator',
  'null-terminated',
  'segmentation fault',
  'valgrind',
];

// Programming keywords that must NEVER appear in non-programming courses
const PROGRAMMING_CONTAMINATION_TERMS = [
  'compiler',
  'source code',
  'syntax error',
  'variable declaration',
  'for loop',
  'while loop',
  'array indexing',
  'data structures',
  'pointer',
  'pointers',
  'malloc',
  'object-oriented',
  'polymorphism',
  'inheritance hierarchy',
  'database schema',
  'sql query',
  'docker container',
  'rest api',
  'unit testing framework',
  'ide configuration',
  'git repository',
  'runtime environment',
];

// Photography keywords that must not appear in French or general non-photography courses
const PHOTOGRAPHY_TERMS = [
  'aperture',
  'shutter speed',
  'iso sensitivity',
  'depth of field',
  'raw capture',
  'focal length',
  'dslr',
  'mirrorless',
  'light meter',
  'histogram',
  'exposure triangle',
  'color space (adobergb)',
];

// French/Language keywords that must not appear in Photography or pure technical courses
const LANGUAGE_TERMS = [
  'verb conjugation',
  'nasal sounds',
  'salutations',
  'french grammar',
  'prononciation',
  'tu vs vous',
  'partitive article',
  'passé composé',
  'imparfait',
  'vocabulaire',
];

/**
 * Rigorously checks generated curriculum for domain purity, anti-contamination,
 * and structural alignment with the requested subject and technology context.
 */
export function validateSubjectRelevance(
  curriculum: StructuredCurriculumTree,
  input: SubjectRelevanceValidationInput
): SubjectRelevanceValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const findings: QualityFinding[] = [];

  const subjectNameLower = (input.subjectName || '').toLowerCase();
  const langLower = (input.technologyContext?.programmingLanguage || '').toLowerCase();
  const isJava = subjectNameLower.includes('java') && !subjectNameLower.includes('javascript') ||
                 (langLower.includes('java') && !langLower.includes('javascript'));
  const isPython = subjectNameLower.includes('python') || langLower.includes('python');
  const isC = (/\bc\b/i.test(subjectNameLower) && !subjectNameLower.includes('c++') && !subjectNameLower.includes('c#')) ||
              (/\bc\b/i.test(langLower) && !langLower.includes('c++') && !langLower.includes('c#'));
  const isPhotography = subjectNameLower.includes('photograph');
  const isFrench = subjectNameLower.includes('french');
  const isLanguageLearning = isFrench || /german|spanish|italian|japanese|mandarin|english|language/i.test(subjectNameLower);
  const isNonProgramming = isPhotography || isLanguageLearning ||
    /music|dance|art|history|literature|business communication|marketing|chemistry|biology|philosophy/i.test(subjectNameLower);

  const allSessions = (curriculum.modules || []).flatMap((m) => m.sessions || []);

  if (allSessions.length === 0) {
    errors.push('Curriculum contains no sessions.');
    return { valid: false, errors, warnings, findings };
  }

  // Collect all text from curriculum for inspection
  const fullText = allSessions
    .map((s) => [
      s.title,
      s.pedagogicalNotes || '',
      ...(s.learningObjectives || []),
      ...(s.topics || []).flatMap((t) => [t.title, t.description || '', ...(t.subtopics || []).map((st: any) => typeof st === 'string' ? st : st.title)]),
    ].join(' '))
    .join(' ')
    .toLowerCase();

  // 1. Anti-Contamination Check: Java must NOT have C artifacts
  if (isJava && !isC) {
    for (const term of C_CONTAMINATION_TERMS) {
      if (fullText.includes(term.toLowerCase())) {
        const msg = `Cross-domain contamination detected: C programming artifact "${term}" found in Java curriculum.`;
        errors.push(msg);
        findings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          message: msg,
          recommendation: 'Remove C-specific memory management and syntax from Java curriculum.',
        });
      }
    }
  }

  // 2. Anti-Contamination Check: Python must NOT have C artifacts
  if (isPython && !isC) {
    for (const term of C_CONTAMINATION_TERMS) {
      if (fullText.includes(term.toLowerCase())) {
        const msg = `Cross-domain contamination detected: C programming artifact "${term}" found in Python curriculum.`;
        errors.push(msg);
        findings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          message: msg,
          recommendation: 'Remove C-specific memory management and syntax from Python curriculum.',
        });
      }
    }
  }

  // 3. Anti-Contamination Check: Non-programming courses must NOT have programming jargon
  if (isNonProgramming) {
    for (const term of PROGRAMMING_CONTAMINATION_TERMS) {
      if (fullText.includes(term.toLowerCase())) {
        const msg = `Cross-domain contamination detected: Computing/programming jargon "${term}" found in non-programming course "${input.subjectName}".`;
        errors.push(msg);
        findings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          message: msg,
          recommendation: `Remove computing references from this ${input.subjectName} curriculum.`,
        });
      }
    }
  }

  // 4. Anti-Contamination Check: French must NOT have Photography artifacts
  if (isFrench) {
    for (const term of PHOTOGRAPHY_TERMS) {
      if (fullText.includes(term.toLowerCase())) {
        const msg = `Cross-domain contamination detected: Photography term "${term}" found in French language curriculum.`;
        errors.push(msg);
        findings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          message: msg,
        });
      }
    }
  }

  // 5. Anti-Contamination Check: Photography must NOT have Language artifacts
  if (isPhotography) {
    for (const term of LANGUAGE_TERMS) {
      if (fullText.includes(term.toLowerCase())) {
        const msg = `Cross-domain contamination detected: Language learning term "${term}" found in Photography curriculum.`;
        errors.push(msg);
        findings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          message: msg,
        });
      }
    }
  }

  // 6. Integrate blueprint-level domain relevance checks
  const blueprint = analyzeSubjectDomain({
    subjectName: input.subjectName,
    technologyContext: input.technologyContext as any,
  });
  const domainValidation = validateDomainRelevance(curriculum, blueprint, input.trackType);
  if (!domainValidation.valid) {
    domainValidation.findings
      .filter((f) => f.severity === 'ERROR')
      .forEach((f) => {
        errors.push(f.message);
        findings.push(f);
      });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    findings,
  };
}
