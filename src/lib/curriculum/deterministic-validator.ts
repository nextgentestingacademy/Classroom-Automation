import type {
  StructuredCurriculumTree,
  DeterministicValidationResult,
  CurriculumSessionItem,
  QualityFinding,
} from './types';

import { analyzeSubjectDomain } from './domain-analyzer';
import { validateDomainRelevance } from './domain-relevance-validator';

export interface DeterministicValidatorParams {
  curriculum: StructuredCurriculumTree;
  expectedSessionCount: number;
  expectedHoursPerSession: number;
  expectedTotalHours: number;
  trackType: 'THEORY' | 'PRACTICAL';
  subjectName?: string;
  technologyContext?: any;
}

const GENERIC_BOILERPLATE_PATTERNS: { pattern: RegExp; name: string }[] = [
  { pattern: /core methodologies & system architecture/i, name: 'Core Methodologies & System Architecture' },
  { pattern: /core principles & analytical methods/i, name: 'Core Principles & Analytical Methods' },
  { pattern: /apply systematic methods to solve domain problems/i, name: 'Apply systematic methods to solve domain problems' },
  { pattern: /demonstrate conceptual comprehension of core module/i, name: 'Demonstrate conceptual comprehension of core module' },
  { pattern: /overview and formal definitions/i, name: 'Overview and Formal Definitions' },
  { pattern: /systematic execution & case studies/i, name: 'Systematic Execution & Case Studies' },
  { pattern: /analyze, design, and evaluate foundational architectures/i, name: 'Analyze, design, and evaluate foundational architectures' },
];

const STRICT_GENERIC_PATTERNS: { pattern: RegExp; name: string }[] = [
  { pattern: /domain taxonomy/i, name: 'Domain Taxonomy' },
  { pattern: /core definitions & boundaries/i, name: 'Core Definitions & Boundaries' },
  { pattern: /conceptual models/i, name: 'Conceptual Models' },
  { pattern: /foundational invariants & core concepts/i, name: 'Foundational Invariants & Core Concepts' },
];

function tokenizeText(text: string): Set<string> {
  const stopWords = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'in', 'is', 'it', 'its',
    'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with', 'session', 'lab', 'module'
  ]);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
  return new Set(words);
}

function calculateTokenSimilarity(textA: string, textB: string): number {
  const setA = tokenizeText(textA);
  const setB = tokenizeText(textB);
  if (setA.size === 0 && setB.size === 0) return 1.0;
  if (setA.size === 0 || setB.size === 0) return 0.0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function isRevisionSession(title: string): boolean {
  const lower = title.toLowerCase();
  return (
    lower.includes('revision') ||
    lower.includes('recap') ||
    lower.includes('review') ||
    lower.includes('reinforcement') ||
    lower.includes('summary')
  );
}

/**
 * Executes strict, deterministic business, capacity, and pedagogical validations on a curriculum tree.
 * Independent of LLM evaluation — checks hard numerical, structural, repetition, and ordering invariants.
 */
export function validateCurriculumDeterministically(
  params: DeterministicValidatorParams
): DeterministicValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const qualityFindings: QualityFinding[] = [];
  const { curriculum, expectedSessionCount, expectedHoursPerSession, expectedTotalHours, trackType } =
    params;

  // 1. Flatten all sessions across modules
  const allSessions: CurriculumSessionItem[] = [];
  const sessionNumbersEncountered = new Set<number>();
  const sessionTitlesEncountered = new Map<string, number>();
  const moduleTitlesEncountered = new Map<string, number>();

  if (!curriculum.modules || curriculum.modules.length === 0) {
    errors.push('Curriculum contains zero modules. At least 1 module is required.');
    return { valid: false, errors, warnings, qualityFindings };
  }

  let calculatedTotalHours = 0;

  curriculum.modules.forEach((mod, modIdx) => {
    const expectedModNum = modIdx + 1;
    if (mod.moduleNumber !== expectedModNum) {
      warnings.push(
        `Module at index ${modIdx} has moduleNumber ${mod.moduleNumber}, expected ${expectedModNum}.`
      );
    }

    if (!mod.title || mod.title.trim().length === 0) {
      errors.push(`Module ${mod.moduleNumber} is missing a valid title.`);
    } else {
      const normalizedModTitle = mod.title.trim().toLowerCase();
      if (moduleTitlesEncountered.has(normalizedModTitle)) {
        const prevMod = moduleTitlesEncountered.get(normalizedModTitle);
        const msg = `Duplicate module title: Module ${mod.moduleNumber} and Module ${prevMod} share identical title "${mod.title}". Modules must represent distinct competency areas.`;
        qualityFindings.push({
          severity: 'ERROR',
          category: 'DUPLICATION',
          message: msg,
          recommendation: 'Redesign modules to represent distinct pedagogical competency domains.',
        });
      } else {
        moduleTitlesEncountered.set(normalizedModTitle, mod.moduleNumber);
      }
    }

    if (!mod.sessions || mod.sessions.length === 0) {
      errors.push(`Module ${mod.moduleNumber} ("${mod.title}") has no sessions.`);
      return;
    }

    let moduleHoursSum = 0;

    mod.sessions.forEach((session) => {
      allSessions.push(session);
      moduleHoursSum += Number(session.durationHours || 0);

      // Check title
      if (!session.title || session.title.trim().length === 0) {
        errors.push(`Session ${session.sessionNumber} has an empty or blank title.`);
      }

      // Check duplicate session numbers
      if (sessionNumbersEncountered.has(session.sessionNumber)) {
        errors.push(
          `Duplicate session number ${session.sessionNumber} detected in module "${mod.title}".`
        );
      } else {
        sessionNumbersEncountered.add(session.sessionNumber);
      }

      // Check exact duplicate session titles
      const normalizedTitle = session.title ? session.title.trim().toLowerCase() : '';
      if (normalizedTitle && sessionTitlesEncountered.has(normalizedTitle)) {
        const prevSession = sessionTitlesEncountered.get(normalizedTitle)!;
        const isRecap = isRevisionSession(session.title);
        const msg = `Identical title "${session.title}" used for both Session ${prevSession} and Session ${session.sessionNumber}.`;
        if (isRecap) {
          warnings.push(msg);
          qualityFindings.push({
            severity: 'INFO',
            category: 'DUPLICATION',
            sessionNumber: session.sessionNumber,
            message: `${msg} (Identified as intentional revision session).`,
          });
        } else {
          warnings.push(msg);
          qualityFindings.push({
            severity: 'ERROR',
            category: 'DUPLICATION',
            sessionNumber: session.sessionNumber,
            message: `${msg} Every instructional session must have a unique purpose.`,
            recommendation: 'Give each session a distinct, subject-specific title and focus.',
          });
        }
      } else if (normalizedTitle) {
        sessionTitlesEncountered.set(normalizedTitle, session.sessionNumber);
      }

      // Check session duration constraint
      const dur = Number(session.durationHours);
      if (isNaN(dur) || dur <= 0) {
        errors.push(
          `Session ${session.sessionNumber} has invalid duration: ${session.durationHours} hrs.`
        );
      } else if (Math.abs(dur - expectedHoursPerSession) > 0.01) {
        errors.push(
          `Session ${session.sessionNumber} duration (${dur} hrs) does not match configured duration (${expectedHoursPerSession} hrs).`
        );
      }

      // Check learning objectives
      if (!session.learningObjectives || session.learningObjectives.length === 0) {
        errors.push(
          `Session ${session.sessionNumber} ("${session.title}") is missing learning objectives.`
        );
      }

      // Check topics
      if (!session.topics || session.topics.length === 0) {
        errors.push(
          `Session ${session.sessionNumber} ("${session.title}") has no topics assigned.`
        );
      } else {
        session.topics.forEach((topic) => {
          if (!topic.title || topic.title.trim().length === 0) {
            errors.push(
              `Session ${session.sessionNumber} has a topic with an empty title.`
            );
          }
        });
      }

      // Check prerequisites ordering (cannot depend on future or current session)
      if (session.prerequisites && session.prerequisites.length > 0) {
        session.prerequisites.forEach((prereq) => {
          const match = prereq.match(/Session\s+(\d+)/i) || prereq.match(/Lab\s+(\d+)/i);
          if (match) {
            const prereqNum = parseInt(match[1], 10);
            if (prereqNum >= session.sessionNumber) {
              const isSelf = prereqNum === session.sessionNumber;
              const msg = isSelf
                ? `Invalid prerequisite in Session ${session.sessionNumber}: cannot be a prerequisite of itself ("${prereq}").`
                : `Invalid prerequisite in Session ${session.sessionNumber}: cannot depend on future session "${prereq}".`;
              qualityFindings.push({
                severity: 'ERROR',
                category: 'PREREQUISITE',
                sessionNumber: session.sessionNumber,
                message: msg,
                recommendation: 'Prerequisites must only reference prior completed sessions.',
              });
            }
          }
        });
      }
    });

    calculatedTotalHours += moduleHoursSum;
  });

  // 2. Exact Session Count Constraint
  if (allSessions.length !== expectedSessionCount) {
    errors.push(
      `Exact Session Count Mismatch: Configured for ${expectedSessionCount} ${trackType.toLowerCase()} sessions, but generated curriculum contains ${allSessions.length} sessions.`
    );
  }

  // 3. Consecutive Session Numbering
  allSessions.sort((a, b) => a.sessionNumber - b.sessionNumber);
  for (let i = 0; i < allSessions.length; i++) {
    const expectedNum = i + 1;
    if (allSessions[i].sessionNumber !== expectedNum) {
      errors.push(
        `Session sequence gap or disorder: Expected session ${expectedNum} at position ${i + 1}, found session ${allSessions[i].sessionNumber}.`
      );
      break;
    }
  }

  // 4. Exact Capacity Math (F x G or H x I)
  calculatedTotalHours = Number(calculatedTotalHours.toFixed(1));
  const expectedHoursFormatted = Number(expectedTotalHours.toFixed(1));
  if (Math.abs(calculatedTotalHours - expectedHoursFormatted) > 0.05) {
    errors.push(
      `Total Allotted Hours Mismatch: Configured budget is ${expectedHoursFormatted} hrs (${expectedSessionCount} x ${expectedHoursPerSession} hrs), but session sum is ${calculatedTotalHours} hrs.`
    );
  }

  // 5. Course Learning Outcomes Check
  if (
    !curriculum.courseLearningOutcomes ||
    curriculum.courseLearningOutcomes.length === 0
  ) {
    warnings.push('Curriculum lacks top-level course learning outcomes.');
    qualityFindings.push({
      severity: 'WARNING',
      category: 'ALIGNMENT',
      message: 'Curriculum lacks top-level course learning outcomes (CLOs).',
      recommendation: 'Define 3 to 6 overarching Course Learning Outcomes.',
    });
  } else {
    // Check for duplicate CLO descriptions
    const cloDescSet = new Set<string>();
    curriculum.courseLearningOutcomes.forEach((clo) => {
      const norm = clo.description.trim().toLowerCase();
      if (cloDescSet.has(norm)) {
        qualityFindings.push({
          severity: 'ERROR',
          category: 'DUPLICATION',
          message: `Duplicate Course Learning Outcome detected: "${clo.description}".`,
          recommendation: 'Ensure each CLO represents a distinct high-level competency.',
        });
      } else {
        cloDescSet.add(norm);
      }
    });
  }

  // 6. Non-Repetition & Near-Duplicate Session Detection
  let nearDuplicatePairCount = 0;
  for (let i = 0; i < allSessions.length; i++) {
    for (let j = i + 1; j < allSessions.length; j++) {
      const sA = allSessions[i];
      const sB = allSessions[j];
      if (isRevisionSession(sA.title) || isRevisionSession(sB.title)) continue;

      const sim = calculateTokenSimilarity(sA.title, sB.title);
      // High token similarity on non-trivial titles indicates repetitive templating
      if (sim >= 0.8 && sA.title.length > 20 && sB.title.length > 20) {
        nearDuplicatePairCount++;
        if (nearDuplicatePairCount <= 3) {
          qualityFindings.push({
            severity: 'WARNING',
            category: 'REPETITION',
            sessionNumber: sB.sessionNumber,
            message: `Near-duplicate session titles detected: Session ${sA.sessionNumber} ("${sA.title}") and Session ${sB.sessionNumber} ("${sB.title}").`,
            recommendation: 'Differentiate session topics and instructional focus.',
          });
        }
      }
    }
  }

  if (nearDuplicatePairCount >= 3) {
    const excessiveMsg = `Excessive near-duplicate session titles detected (${nearDuplicatePairCount} pairs). Curriculum appears repetitive or template-generated.`;
    qualityFindings.push({
      severity: 'ERROR',
      category: 'REPETITION',
      message: excessiveMsg,
      recommendation: 'Regenerate curriculum with unique pedagogical purposes for each session.',
    });
  }

  // 7. Duplicate Learning Objectives Across Sessions
  const objectiveOccurrences = new Map<string, number[]>();
  allSessions.forEach((s) => {
    (s.learningObjectives || []).forEach((lo) => {
      const norm = lo.trim().toLowerCase();
      if (!objectiveOccurrences.has(norm)) {
        objectiveOccurrences.set(norm, []);
      }
      objectiveOccurrences.get(norm)!.push(s.sessionNumber);
    });
  });

  objectiveOccurrences.forEach((sessionNums, loText) => {
    if (sessionNums.length >= 3) {
      const msg = `Identical learning objective repeated across ${sessionNums.length} sessions (Sessions ${sessionNums.join(', ')}): "${loText}"`;
      qualityFindings.push({
        severity: 'ERROR',
        category: 'REPETITION',
        message: msg,
        recommendation: 'Formulate distinct, measurable learning outcomes tailored to each session.',
      });
    } else if (sessionNums.length === 2) {
      qualityFindings.push({
        severity: 'WARNING',
        category: 'REPETITION',
        message: `Identical learning objective shared between Session ${sessionNums[0]} and Session ${sessionNums[1]}: "${loText}"`,
      });
    }
  });

  // 8. Duplicate Topic Sets Across Sessions
  const topicSignatureMap = new Map<string, number>();
  allSessions.forEach((s) => {
    if (isRevisionSession(s.title)) return;
    const topicSignature = (s.topics || [])
      .map((t) => t.title.trim().toLowerCase())
      .sort()
      .join(' | ');

    if (topicSignature.length > 5) {
      if (topicSignatureMap.has(topicSignature)) {
        const prevSession = topicSignatureMap.get(topicSignature)!;
        qualityFindings.push({
          severity: 'ERROR',
          category: 'DUPLICATION',
          sessionNumber: s.sessionNumber,
          message: `Identical topic set detected between Session ${prevSession} and Session ${s.sessionNumber}.`,
          recommendation: 'Ensure each session introduces distinct subject topics.',
        });
      } else {
        topicSignatureMap.set(topicSignature, s.sessionNumber);
      }
    }
  });

  // 9. Generic Filler / Placeholder Pattern Detection
  GENERIC_BOILERPLATE_PATTERNS.forEach(({ pattern, name }) => {
    let matchCount = 0;
    const matchedSessions: number[] = [];

    allSessions.forEach((s) => {
      const fullSessionText = `${s.title} ${(s.topics || []).map((t) => `${t.title} ${t.description || ''}`).join(' ')} ${(s.learningObjectives || []).join(' ')}`;
      if (pattern.test(fullSessionText)) {
        matchCount++;
        matchedSessions.push(s.sessionNumber);
      }
    });

    if (matchCount >= 3) {
      const msg = `Repetitive generic filler pattern detected across ${matchCount} sessions (Sessions ${matchedSessions.slice(0, 5).join(', ')}): "${name}". Curriculum must be subject-specific.`;
      qualityFindings.push({
        severity: 'ERROR',
        category: 'RELEVANCE',
        message: msg,
        recommendation: 'Replace generic placeholders with concrete domain terminology and subject concepts.',
      });
    }
  });

  // 9a. Strict Disallowed Placeholder Detection (Immediate Fatal Rejection)
  STRICT_GENERIC_PATTERNS.forEach(({ pattern, name }) => {
    allSessions.forEach((s) => {
      const fullSessionText = `${s.title} ${(s.topics || []).map((t) => `${t.title} ${t.description || ''} ${(t.subtopics || []).map((st: any) => typeof st === 'string' ? st : st.title).join(' ')}`).join(' ')} ${(s.learningObjectives || []).join(' ')}`;
      if (pattern.test(fullSessionText)) {
        const errorMsg = `Disallowed generic placeholder detected in Session ${s.sessionNumber}: "${name}". Curriculum must contain concrete, subject-specific academic topics.`;
        errors.push(errorMsg);
        qualityFindings.push({
          severity: 'ERROR',
          category: 'RELEVANCE',
          sessionNumber: s.sessionNumber,
          message: errorMsg,
          recommendation: 'Replace generic placeholders with concrete domain algorithms, principles, or implementations.',
        });
      }
    });
  });

  // 10. Session -> CLO Alignment Check
  if (curriculum.courseLearningOutcomes && curriculum.courseLearningOutcomes.length > 0) {
    const validCloCodes = new Set(curriculum.courseLearningOutcomes.map((c) => c.outcomeCode));
    let sessionsWithCloAlignment = 0;

    allSessions.forEach((s) => {
      if (s.cloAlignment && s.cloAlignment.length > 0) {
        sessionsWithCloAlignment++;
        s.cloAlignment.forEach((code) => {
          if (!validCloCodes.has(code)) {
            qualityFindings.push({
              severity: 'WARNING',
              category: 'ALIGNMENT',
              sessionNumber: s.sessionNumber,
              message: `Session ${s.sessionNumber} references unknown Course Learning Outcome "${code}".`,
            });
          }
        });
      }
    });

    if (sessionsWithCloAlignment > 0 && sessionsWithCloAlignment < allSessions.length) {
      qualityFindings.push({
        severity: 'WARNING',
        category: 'ALIGNMENT',
        message: `Only ${sessionsWithCloAlignment} of ${allSessions.length} sessions have explicit CLO alignment.`,
        recommendation: 'Map each session to its contributing Course Learning Outcomes.',
      });
    }
  }

  // 11. Cognitive Progression / Bloom Distribution Check
  const bloomVerbs = {
    higherOrder: ['analyze', 'evaluate', 'create', 'design', 'implement', 'construct', 'optimize', 'synthesize', 'formulate', 'integrate'],
    foundational: ['identify', 'describe', 'explain', 'summarize', 'recognize', 'define', 'list', 'recall', 'understand']
  };

  let foundationalCount = 0;
  let higherOrderCount = 0;

  allSessions.forEach((s) => {
    const text = (s.learningObjectives || []).join(' ').toLowerCase();
    if (bloomVerbs.higherOrder.some((v) => text.includes(v))) {
      higherOrderCount++;
    } else if (bloomVerbs.foundational.some((v) => text.includes(v))) {
      foundationalCount++;
    }
  });

  // In a long course (> 10 sessions), if there are zero higher-order cognitive objectives, warn
  if (allSessions.length >= 10 && higherOrderCount === 0 && foundationalCount > 0) {
    qualityFindings.push({
      severity: 'WARNING',
      category: 'BLOOM',
      message: 'Limited cognitive-level diversity across sessions: course focuses almost exclusively on low-level recall and explanation without higher-order analysis or implementation.',
      recommendation: 'Incorporate higher-order Bloom levels (Apply, Analyze, Evaluate, Create) in later sessions.',
    });
  }

  // 12. Semantic Domain Relevance, Ecosystem Purity & Practical Quality
  const subjectForAnalysis = params.subjectName || curriculum.courseTitle;
  if (subjectForAnalysis) {
    const blueprint = analyzeSubjectDomain({
      subjectName: subjectForAnalysis,
      technologyContext: params.technologyContext,
    });
    const domainResult = validateDomainRelevance(curriculum, blueprint, trackType);
    domainResult.findings.forEach((f) => {
      qualityFindings.push(f);
      if (f.severity === 'ERROR') {
        errors.push(f.message);
      } else if (f.severity === 'WARNING') {
        warnings.push(f.message);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    qualityFindings,
  };
}
