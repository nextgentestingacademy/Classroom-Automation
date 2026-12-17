import type { StructuredCurriculumTree, QualityFinding } from './types';
import type { SubjectDomainBlueprint } from './domain-analyzer';

export interface DomainRelevanceValidationResult {
  valid: boolean;
  findings: QualityFinding[];
  score: number; // 0 to 100
}

const SUSPICIOUS_GENERIC_PHRASES = [
  'architectural invariants',
  'behavioral protocols',
  'formal modeling techniques',
  'methodological frameworks',
  'domain taxonomy',
  'conceptual models',
  'state synchronization',
  'standard patterns',
  'foundational axioms',
  'threat surface analysis',
  'operating models',
  'component classification',
  'interaction workflows',
  'process models',
  'baseline standards',
  'definitions and scope',
];

const COMPUTING_CONTAMINATION_TERMS = [
  'compiler',
  'malloc',
  'database schema',
  'sql select',
  'tcp handshake',
  'docker container',
  'rest api',
  'routing table',
  'unit testing framework',
];

const JS_ECOSYSTEM_KEYWORDS = [
  'npm',
  'jest',
  'mocha',
  'vitest',
  'istanbul',
  'c8',
  'node.js',
  'package.json',
  'eslint',
  'webpack',
  'typescript runtime',
];

function tokenize(text: string): Set<string> {
  const stopWords = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'in', 'is', 'it', 'its',
    'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with', 'session', 'lab', 'module',
    'using', 'based', 'introduction', 'intro', 'part', 'overview', 'overview of', 'and its', 'in'
  ]);
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !stopWords.has(w))
  );
}

/**
 * Validates semantic domain relevance, learner-level appropriateness, ecosystem purity,
 * and topic-session alignment against the SubjectDomainBlueprint.
 */
export function validateDomainRelevance(
  curriculum: StructuredCurriculumTree,
  blueprint: SubjectDomainBlueprint,
  trackType: 'THEORY' | 'PRACTICAL'
): DomainRelevanceValidationResult {
  const findings: QualityFinding[] = [];
  const allSessions = (curriculum.modules || []).flatMap((m) => m.sessions || []);

  // 1. Generic Content Contamination & Inappropriate Abstraction Check
  allSessions.forEach((s) => {
    const sessionFullText = [
      s.title,
      ...(s.learningObjectives || []),
      ...(s.topics || []).flatMap((t) => [t.title, t.description, ...(t.subtopics || []).map((st: any) => typeof st === 'string' ? st : st.title)]),
    ].join(' ').toLowerCase();

    SUSPICIOUS_GENERIC_PHRASES.forEach((phrase) => {
      if (sessionFullText.includes(phrase)) {
        const isIntroCourse = blueprint.learnerLevel === 'INTRODUCTORY';
        const isProgramming = blueprint.domainCategory === 'PROGRAMMING_FUNDAMENTALS';
        const isLanguage = blueprint.domainCategory === 'LANGUAGE_LEARNING';
        const isArts = blueprint.domainCategory === 'ARTS_MEDIA';

        if (isIntroCourse || isProgramming || isLanguage || isArts) {
          findings.push({
            severity: 'ERROR',
            category: 'RELEVANCE',
            sessionNumber: s.sessionNumber,
            message: `Disallowed generic academic filler "${phrase}" detected in Session ${s.sessionNumber} ("${s.title}"). In a ${blueprint.domainCategory} course, topics must be concrete and domain-specific.`,
            recommendation: `Replace abstract filler with concrete ${blueprint.domainCategory} concepts.`,
          });
        } else {
          findings.push({
            severity: 'WARNING',
            category: 'RELEVANCE',
            sessionNumber: s.sessionNumber,
            message: `Generic terminology "${phrase}" detected in Session ${s.sessionNumber}. Ensure it is genuinely grounded in the course domain.`,
          });
        }
      }
    });

    // Cross-Domain Contamination Check (Non-computing courses must not contain computing jargon)
    if (blueprint.domainCategory === 'LANGUAGE_LEARNING' || blueprint.domainCategory === 'ARTS_MEDIA') {
      COMPUTING_CONTAMINATION_TERMS.forEach((term) => {
        if (sessionFullText.includes(term)) {
          findings.push({
            severity: 'ERROR',
            category: 'RELEVANCE',
            sessionNumber: s.sessionNumber,
            message: `Inappropriate computing terminology "${term}" detected in non-computing Session ${s.sessionNumber} ("${s.title}").`,
            recommendation: `Remove computing references from this ${blueprint.domainCategory} curriculum.`,
          });
        }
      });
    }
  });

  // 2. Technology Ecosystem Purity Check
  const lang = blueprint.technologyContext.programmingLanguage?.toLowerCase() || '';
  if (lang.includes('java') && !lang.includes('javascript')) {
    allSessions.forEach((s) => {
      const sessionText = [
        s.title,
        ...(s.learningObjectives || []),
        ...(s.topics || []).map((t) => t.title),
      ].join(' ').toLowerCase();

      JS_ECOSYSTEM_KEYWORDS.forEach((keyword) => {
        if (sessionText.includes(keyword)) {
          findings.push({
            severity: 'ERROR',
            category: 'RELEVANCE',
            sessionNumber: s.sessionNumber,
            message: `Ecosystem Contamination: JavaScript/Node.js tooling "${keyword}" detected in Java curriculum (Session ${s.sessionNumber}). Must use Java-native tools (JUnit 5, JaCoCo, Maven/Gradle).`,
            recommendation: 'Replace non-Java tooling with authentic Java 25.0.1 standard libraries or tooling.',
          });
        }
      });
    });
  }

  // 3. Learner-Level Appropriateness Check
  if (blueprint.learnerLevel === 'INTRODUCTORY') {
    // First 3 sessions must cover foundations, not advanced distributed systems
    const firstFewSessions = allSessions.filter((s) => s.sessionNumber <= 3);
    firstFewSessions.forEach((s) => {
      const titleLower = s.title.toLowerCase();
      if (
        titleLower.includes('deadlock') ||
        titleLower.includes('threat model') ||
        titleLower.includes('security architecture') ||
        titleLower.includes('state synchronization') ||
        titleLower.includes('concurrency optimization') ||
        titleLower.includes('distributed')
      ) {
        findings.push({
          severity: 'ERROR',
          category: 'PROGRESSION',
          sessionNumber: s.sessionNumber,
          message: `Learner Level Mismatch: Session ${s.sessionNumber} ("${s.title}") introduces advanced enterprise/distributed topics before foundational concepts are established in this introductory course.`,
          recommendation: 'Cover foundational syntax, problem-solving, and basic constructs in early sessions.',
        });
      }
    });
  }

  // 4. Session Semantic Alignment: Title -> Objectives -> Topics
  allSessions.forEach((s) => {
    const titleTokens = tokenize(s.title);
    const topics = s.topics || [];

    if (topics.length === 0) {
      findings.push({
        severity: 'ERROR',
        category: 'COHERENCE',
        sessionNumber: s.sessionNumber,
        message: `Session ${s.sessionNumber} ("${s.title}") has no defined topics.`,
      });
      return;
    }

    // Check if topics contradict or are completely unrelated to title
    topics.forEach((t, tIdx) => {
      const topicTokens = tokenize(t.title);
      const subtopicTokens = (t.subtopics || []).flatMap((st: any) =>
        Array.from(tokenize(typeof st === 'string' ? st : st.title))
      );
      const allTopicWords = new Set([...topicTokens, ...subtopicTokens]);

      // If session title explicitly mentions specific concepts (e.g. "Functions" or "Variables" or "Arrays" or "Pointers")
      const specificKeywords = ['variable', 'function', 'array', 'string', 'pointer', 'loop', 'decision', 'operator', 'struct', 'file', 'ip', 'subnet', 'routing', 'tcp', 'dns'];
      const matchedSpecific = specificKeywords.filter((k) => titleTokens.has(k) || s.title.toLowerCase().includes(k));

      if (matchedSpecific.length > 0) {
        // Check if ANY topic or subtopic relates to the specific keyword
        const topicMentionsKeyword = Array.from(allTopicWords).some((w) =>
          matchedSpecific.some((k) => w.includes(k) || k.includes(w))
        ) || (t.description && matchedSpecific.some((k) => t.description!.toLowerCase().includes(k)));

        // If the topic is an abstract system architecture phrase instead of the titled concept:
        const isAbstractArchitecture = /architectural|behavioral protocol|formal model|state synchronization|taxonomy/i.test(t.title);
        if (isAbstractArchitecture && !topicMentionsKeyword) {
          findings.push({
            severity: 'ERROR',
            category: 'ALIGNMENT',
            sessionNumber: s.sessionNumber,
            message: `Session Semantic Misalignment: Session ${s.sessionNumber} is titled "${s.title}", but Topic ${tIdx + 1} is "${t.title}". Topics must directly elaborate the session title.`,
            recommendation: `Align topic title and subtopics directly to "${s.title}".`,
          });
        }
      }
    });
  });

  // 5. Practical Track Implementation Quality & Difficulty Progression
  if (trackType === 'PRACTICAL') {
    let prevDifficultyWeight = 0;
    const diffWeights: Record<string, number> = {
      BEGINNER: 1,
      EASY: 2,
      INTERMEDIATE: 3,
      ADVANCED: 4,
    };

    allSessions.forEach((s, sIdx) => {
      const titleLower = s.title.toLowerCase();

      // Check doubled prefix
      if (/^lab\s+\d+:\s*lab\s+\d+:/i.test(s.title)) {
        findings.push({
          severity: 'ERROR',
          category: 'COHERENCE',
          sessionNumber: s.sessionNumber,
          message: `Doubled prefix detected in practical title: "${s.title}". Title must have clean single "Lab N: <Title>" format.`,
        });
      }

      // Determine if practical is programming-oriented based on blueprint or session content
      const fullPracticalText = [
        s.title,
        ...(s.learningObjectives || []),
        s.pedagogicalNotes || '',
        ...(s.topics || []).flatMap((t) => [t.title, t.description]),
      ].join(' ').toLowerCase();

      const isProgrammingSession =
        blueprint.isProgramming ||
        fullPracticalText.includes('program') ||
        fullPracticalText.includes('code') ||
        fullPracticalText.includes('implement') ||
        fullPracticalText.includes('script') ||
        fullPracticalText.includes('test suite') ||
        fullPracticalText.includes('typescript') ||
        fullPracticalText.includes('javascript') ||
        fullPracticalText.includes('java') ||
        fullPracticalText.includes('python') ||
        fullPracticalText.includes('c++') ||
        /\bc\b/.test(fullPracticalText);

      if (isProgrammingSession) {
        const hasImplementationFocus =
          fullPracticalText.includes('program') ||
          fullPracticalText.includes('implement') ||
          fullPracticalText.includes('code') ||
          fullPracticalText.includes('exercise') ||
          fullPracticalText.includes('algorithm') ||
          fullPracticalText.includes('develop') ||
          fullPracticalText.includes('debug') ||
          fullPracticalText.includes('write') ||
          fullPracticalText.includes('compile') ||
          fullPracticalText.includes('setup') ||
          fullPracticalText.includes('calculator') ||
          fullPracticalText.includes('array') ||
          fullPracticalText.includes('matrix') ||
          fullPracticalText.includes('search') ||
          fullPracticalText.includes('sort') ||
          fullPracticalText.includes('file') ||
          fullPracticalText.includes('test') ||
          fullPracticalText.includes('assert') ||
          fullPracticalText.includes('suite') ||
          fullPracticalText.includes('coverage') ||
          fullPracticalText.includes('mock');

        if (!hasImplementationFocus) {
          findings.push({
            severity: 'ERROR',
            category: 'PEDAGOGY',
            sessionNumber: s.sessionNumber,
            message: `Practical Lab ${s.sessionNumber} ("${s.title}") lacks concrete programming implementation focus. Practical labs must describe working code exercises, algorithms, or programs.`,
            recommendation: 'Specify concrete implementation activities and problem statements for this lab.',
          });
        }

        // Check for verbatim copy of theory titles
        if (titleLower.includes('architectural invariants & scope') || titleLower.includes('analytical models & methodological')) {
          findings.push({
            severity: 'ERROR',
            category: 'RELEVANCE',
            sessionNumber: s.sessionNumber,
            message: `Practical Lab ${s.sessionNumber} appears to be a renamed copy of a theory lecture rather than a hands-on laboratory exercise.`,
            recommendation: 'Design hands-on coding exercises with setup, implementation, testing, and debugging activities.',
          });
        }
      } else {
        // Non-programming practicals (e.g. Computer Networks, Systems Administration, Database Administration)
        const hasPracticalLabFocus =
          fullPracticalText.includes('configure') ||
          fullPracticalText.includes('packet') ||
          fullPracticalText.includes('capture') ||
          fullPracticalText.includes('inspect') ||
          fullPracticalText.includes('wireshark') ||
          fullPracticalText.includes('analyze') ||
          fullPracticalText.includes('experiment') ||
          fullPracticalText.includes('simulate') ||
          fullPracticalText.includes('troubleshoot') ||
          fullPracticalText.includes('setup') ||
          fullPracticalText.includes('diagnos') ||
          fullPracticalText.includes('trace') ||
          fullPracticalText.includes('ping') ||
          fullPracticalText.includes('subnet') ||
          fullPracticalText.includes('router') ||
          fullPracticalText.includes('test') ||
          fullPracticalText.includes('verify') ||
          fullPracticalText.includes('assert') ||
          fullPracticalText.includes('execute') ||
          fullPracticalText.includes('defect') ||
          fullPracticalText.includes('report') ||
          fullPracticalText.includes('query') ||
          fullPracticalText.includes('sql') ||
          fullPracticalText.includes('schema') ||
          fullPracticalText.includes('table') ||
          fullPracticalText.includes('benchmark') ||
          fullPracticalText.includes('case') ||
          fullPracticalText.includes('suite') ||
          fullPracticalText.includes('plan');

        if (!hasPracticalLabFocus) {
          findings.push({
            severity: 'ERROR',
            category: 'PEDAGOGY',
            sessionNumber: s.sessionNumber,
            message: `Non-programming Practical Lab ${s.sessionNumber} ("${s.title}") lacks concrete procedure/experiment/configuration focus.`,
            recommendation: 'Specify hands-on configuration, simulation, packet analysis, or diagnostic procedures.',
          });
        }
      }
    });
  }

  const errorsCount = findings.filter((f) => f.severity === 'ERROR').length;
  const score = Math.max(0, 100 - errorsCount * 25 - findings.filter((f) => f.severity === 'WARNING').length * 5);

  return {
    valid: errorsCount === 0,
    findings,
    score,
  };
}
