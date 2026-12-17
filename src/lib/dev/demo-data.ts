import crypto from 'crypto';
import type { NewInstitute } from '../db/schema/institutes';
import type { NewUser } from '../db/schema/users';
import type { NewSubject } from '../db/schema/subjects';
import type { NewEnrollment } from '../db/schema/enrollments';
import type {
  NewCurriculum,
  NewCurriculumVersion,
  NewCurriculumModule,
  NewCurriculumSession,
  NewCurriculumTopic,
  NewCurriculumLearningOutcome,
} from '../db/schema/curricula';
import type {
  NewSessionContent,
  NewSessionContentVersion,
  NewTheoryContentSection,
} from '../db/schema/session_contents';
import type {
  NewSessionCompletion,
  NewParticipantNote,
  NewParticipantNoteVersion,
} from '../db/schema/participant_notes';
import {
  generateParticipantNotesMarkdown,
  generateParticipantNotesHtml,
} from '../participant-notes/document-packager';
import type { TheoryParticipantNotesTree } from '../participant-notes/types';
import type { StructuredCurriculumTree } from '../curriculum/types';

// ============================================================================
// CONSTANTS & IDS
// ============================================================================

export const DEMO_PASSWORD = 'DemoPassword123!';

export const DEMO_IDS = {
  INSTITUTE: '00000000-0000-4000-a000-000000000001',
  ADMIN_USER: '00000000-0000-4000-a000-000000000010',
  FACULTY_USER: '00000000-0000-4000-a000-000000000020',
  PARTICIPANT_USER: '00000000-0000-4000-a000-000000000030',

  SUBJECT_DBMS: '00000000-0000-4000-a000-000000000100',
  SUBJECT_PYTHON: '00000000-0000-4000-a000-000000000200',

  CURRICULUM_DBMS: '00000000-0000-4000-a000-000000000300',
  CURRICULUM_VERSION_DBMS: '00000000-0000-4000-a000-000000000310',

  MODULE_DBMS_1: '00000000-0000-4000-a000-000000000320',
  SESSION_DBMS_1: '00000000-0000-4000-a000-000000000321',
  SESSION_DBMS_2: '00000000-0000-4000-a000-000000000322',

  SESSION_CONTENT_DBMS_1: '00000000-0000-4000-a000-000000000400',
  SESSION_CONTENT_VERSION_DBMS_1: '00000000-0000-4000-a000-000000000410',

  SESSION_COMPLETION_DBMS_1: '00000000-0000-4000-a000-000000000500',

  PARTICIPANT_NOTE_DBMS_1: '00000000-0000-4000-a000-000000000600',
  PARTICIPANT_NOTE_VERSION_DBMS_1: '00000000-0000-4000-a000-000000000610',
} as const;

// ============================================================================
// 1. DEMO INSTITUTE
// ============================================================================

export const demoInstitute: NewInstitute = {
  id: DEMO_IDS.INSTITUTE,
  name: 'NGTA Demo Institute of Technology',
  code: 'NGTA-DEMO',
  domain: 'demo.local',
  logoUrl: null,
  brandingConfig: {
    primaryColor: '#0f172a',
    accentColor: '#2563eb',
    institutionType: 'UNIVERSITY',
  },
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

// ============================================================================
// 2. DEMO USERS
// ============================================================================

export const demoUsers: NewUser[] = [
  {
    id: DEMO_IDS.ADMIN_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'admin@demo.local',
    firstName: 'Demo',
    lastName: 'Administrator',
    role: 'INSTITUTE_ADMIN',
    avatarUrl: null,
    githubUsername: null,
    metadata: { isDemo: true, department: 'Academic Operations' },
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: DEMO_IDS.FACULTY_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'faculty@demo.local',
    firstName: 'Demo',
    lastName: 'Faculty',
    role: 'FACULTY',
    avatarUrl: null,
    githubUsername: 'demofaculty',
    metadata: { isDemo: true, department: 'Computer Science & Engineering' },
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: DEMO_IDS.PARTICIPANT_USER,
    instituteId: DEMO_IDS.INSTITUTE,
    email: 'participant@demo.local',
    firstName: 'Demo',
    lastName: 'Student',
    role: 'PARTICIPANT',
    avatarUrl: null,
    githubUsername: 'demostudent',
    metadata: { isDemo: true, rollNumber: 'CS-2026-001', batch: '2026' },
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
];

// ============================================================================
// 3. DEMO SUBJECTS
// ============================================================================

export const demoSubjects: NewSubject[] = [
  {
    id: DEMO_IDS.SUBJECT_DBMS,
    instituteId: DEMO_IDS.INSTITUTE,
    facultyId: DEMO_IDS.FACULTY_USER,
    name: 'Database Management Systems',
    code: 'CS-301',
    theoryRequired: true,
    practicalRequired: false,
    theoryCurriculumReady: true,
    practicalCurriculumReady: false,
    theorySessionsCount: 15,
    theoryHoursPerSession: '1.0',
    practicalSessionsCount: 0,
    practicalHoursPerSession: '0.0',
    theoryTopicsAvailable: true,
    practicalTopicsAvailable: false,
    practicalAssessmentType: null,
    programmingLanguage: null,
    languageVersion: null,
    frameworkLibrary: null,
    runtimeCompiler: null,
    devEnvironment: null,
    toolPlatform: null,
    toolVersion: null,
    environmentRequirements: null,
    technologyConfig: {},
    status: 'CONFIGURED',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: DEMO_IDS.SUBJECT_PYTHON,
    instituteId: DEMO_IDS.INSTITUTE,
    facultyId: DEMO_IDS.FACULTY_USER,
    name: 'Python Programming & Cloud Automation',
    code: 'CS-201',
    theoryRequired: true,
    practicalRequired: true,
    theoryCurriculumReady: true,
    practicalCurriculumReady: true,
    theorySessionsCount: 10,
    theoryHoursPerSession: '1.0',
    practicalSessionsCount: 10,
    practicalHoursPerSession: '2.0',
    theoryTopicsAvailable: true,
    practicalTopicsAvailable: true,
    practicalAssessmentType: 'PROGRAMMING',
    programmingLanguage: 'Python',
    languageVersion: '3.12',
    frameworkLibrary: 'FastAPI, PyTest, Pydantic',
    runtimeCompiler: 'CPython 3.12',
    devEnvironment: 'VS Code & Poetry / venv',
    toolPlatform: 'GitHub & Docker',
    toolVersion: '2026.1',
    environmentRequirements: 'Python 3.12+, Poetry 1.8+, Git 2.40+',
    technologyConfig: {
      linter: 'Ruff',
      formatter: 'Black',
      testFramework: 'pytest',
    },
    status: 'CONFIGURED',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
];

// ============================================================================
// 4. DEMO ENROLLMENTS
// ============================================================================

export const demoEnrollments: NewEnrollment[] = [
  {
    id: '00000000-0000-4000-a000-000000000210',
    subjectId: DEMO_IDS.SUBJECT_DBMS,
    participantId: DEMO_IDS.PARTICIPANT_USER,
    status: 'ACTIVE',
    enrolledAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000220',
    subjectId: DEMO_IDS.SUBJECT_PYTHON,
    participantId: DEMO_IDS.PARTICIPANT_USER,
    status: 'ACTIVE',
    enrolledAt: new Date('2026-01-01T00:00:00Z'),
  },
];

// ============================================================================
// 5. DEMO CURRICULUM TREE & VERSIONS (v1.0 APPROVED)
// ============================================================================

export const demoCurriculum: NewCurriculum = {
  id: DEMO_IDS.CURRICULUM_DBMS,
  instituteId: DEMO_IDS.INSTITUTE,
  subjectId: DEMO_IDS.SUBJECT_DBMS,
  type: 'THEORY',
  status: 'APPROVED',
  currentVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  approvedVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoStructuredCurriculumTree: StructuredCurriculumTree = {
  courseTitle: 'Database Management Systems',
  trackType: 'THEORY',
  totalSessions: 15,
  totalHours: 15.0,
  hoursPerSession: 1.0,
  courseLearningOutcomes: [
    {
      outcomeCode: 'CLO-1',
      description: 'Design normalized relational schemas up to Boyce-Codd Normal Form with full integrity constraints.',
      bloomLevel: 'APPLY',
      sequenceOrder: 1,
    },
    {
      outcomeCode: 'CLO-2',
      description: 'Execute complex analytical SQL queries utilizing multi-table joins, subqueries, and grouping.',
      bloomLevel: 'APPLY',
      sequenceOrder: 2,
    },
    {
      outcomeCode: 'CLO-3',
      description: 'Implement ACID transaction management, concurrency control protocols, and storage indexing.',
      bloomLevel: 'EVALUATE',
      sequenceOrder: 3,
    },
  ],
  modules: [
    {
      moduleNumber: 1,
      title: 'Relational Data Modeling & Schema Design',
      description: 'Relational model principles, keys, constraints, and relational algebra operations.',
      estimatedHours: 5.0,
      sequenceOrder: 1,
      sessions: [
        {
          sessionNumber: 1,
          title: 'Introduction to Relational Databases & Schema Design',
          sessionType: 'THEORY',
          durationHours: 1.0,
          sequenceOrder: 1,
          prerequisites: ['Basic set theory', 'Discrete mathematics principles'],
          pedagogicalNotes: 'Emphasize distinction between logical relational schema and physical file storage.',
          sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 2',
          learningObjectives: [
            'Differentiate between relation schemas and relation instances.',
            'Model relational schemas with comprehensive primary and foreign key constraints.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'The Relational Model: Relations, Attributes, and Tuples',
              description: 'Mathematical definitions of relations as subsets of Cartesian products.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Domains and Atomic Attribute Types', sequence: 1 },
                { title: 'Relation Schema vs Relation Instance', sequence: 2 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Integrity Constraints & Referential Integrity',
              description: 'Domain constraints, entity integrity, and foreign key reference rules.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Primary Key and Unique Constraints', sequence: 1 },
                { title: 'Foreign Keys and Cascade Update / Delete Semantics', sequence: 2 },
              ],
            },
          ],
        },
        {
          sessionNumber: 2,
          title: 'Relational Keys, Foreign Key Integrity & Nullability',
          sessionType: 'THEORY',
          durationHours: 1.0,
          sequenceOrder: 2,
          prerequisites: ['Session 1: Introduction to Relational Databases'],
          pedagogicalNotes: 'Clarify common student misconceptions regarding candidate keys vs primary keys.',
          sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 3',
          learningObjectives: [
            'Identify candidate, primary, alternate, and foreign keys in complex relations.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Superkeys, Candidate Keys, and Primary Keys',
              description: 'Formal definitions and minimal uniqueness properties.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Key Minimality Criteria', sequence: 1 },
                { title: 'Choosing Primary Keys', sequence: 2 },
              ],
            },
          ],
        },
      ],
    },
    {
      moduleNumber: 2,
      title: 'Relational Query Languages & Functional Dependencies',
      description: 'SQL queries, joins, aggregates, subqueries, and normalization from 1NF to BCNF.',
      estimatedHours: 5.0,
      sequenceOrder: 2,
      sessions: [
        {
          sessionNumber: 3,
          title: 'Relational Algebra Operations & SQL Translation',
          sessionType: 'THEORY',
          durationHours: 1.0,
          sequenceOrder: 3,
          prerequisites: ['Session 2: Relational Keys'],
          pedagogicalNotes: 'Equivalence proofs between relational algebra and SQL queries.',
          sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 4',
          learningObjectives: [
            'Construct relational algebra expressions for complex data retrieval tasks.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Fundamental Relational Algebra Operators',
              description: 'Select, Project, Cartesian Product, Union, and Set Difference.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Unary Operators: Selection and Projection', sequence: 1 },
                { title: 'Binary Operators and Theta Joins', sequence: 2 },
              ],
            },
          ],
        },
      ],
    },
    {
      moduleNumber: 3,
      title: 'Transactions, Concurrency Control & Indexing',
      description: 'ACID guarantees, serializability, lock protocols, and B-tree storage indexing.',
      estimatedHours: 5.0,
      sequenceOrder: 3,
      sessions: [
        {
          sessionNumber: 4,
          title: 'Transaction ACID Properties & Serializability Schedules',
          sessionType: 'THEORY',
          durationHours: 1.0,
          sequenceOrder: 4,
          prerequisites: ['Session 3: Relational Algebra'],
          pedagogicalNotes: 'Illustrate dirty read, non-repeatable read, and phantom read anomalies visually.',
          sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 14',
          learningObjectives: [
            'Analyze concurrent transaction schedules for conflict serializability.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Transaction States & Atomicity / Durability Logging',
              description: 'Write-ahead logging and recovery managers.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'ACID Guarantees', sequence: 1 },
                { title: 'Conflict and View Serializability', sequence: 2 },
              ],
            },
          ],
        },
      ],
    },
  ],
};

export const demoCurriculumVersion: NewCurriculumVersion = {
  id: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  curriculumId: DEMO_IDS.CURRICULUM_DBMS,
  versionNumber: '1.0',
  versionMajor: 1,
  versionMinor: 0,
  status: 'APPROVED',
  isAuthoritative: true,
  title: 'Database Management Systems: Relational Models, Normalization & ACID Transactions',
  description:
    'Authoritative 15-session academic curriculum covering relational schema modeling, relational algebra, SQL DDL/DML, normalization up to BCNF, and transaction concurrency control.',
  totalSessions: 15,
  totalHours: '15.0',
  generationScenario: 'SCENARIO_A',
  sourceDocumentId: null,
  aiModel: 'gemini-2.5-flash',
  promptId: 'CURRICULUM_SYNTHESIS_V1',
  promptVersion: '1.0.0',
  generationDurationMs: 4200,
  structureSnapshot: demoStructuredCurriculumTree,
  changeSummary: 'Finalized authoritative v1.0 syllabus approved by academic faculty.',
  validationFindings: {
    errors: [],
    warnings: [],
    qualityFindings: [
      {
        severity: 'INFO',
        category: 'PEDAGOGY',
        message: 'Coherent progression from theoretical schema design to physical database storage.',
      },
    ],
  },
  createdBy: DEMO_IDS.FACULTY_USER,
  approvedBy: DEMO_IDS.FACULTY_USER,
  approvedAt: new Date('2026-01-01T00:00:00Z'),
  lockedAt: new Date('2026-01-01T00:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoCurriculumModules: NewCurriculumModule[] = [
  {
    id: DEMO_IDS.MODULE_DBMS_1,
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    moduleNumber: 1,
    title: 'Relational Data Modeling & Schema Design',
    description: 'Relational model principles, keys, constraints, and relational algebra operations.',
    estimatedHours: '5.0',
    sequenceOrder: 1,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000330',
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    moduleNumber: 2,
    title: 'Relational Query Languages & Functional Dependencies',
    description: 'SQL queries, joins, aggregates, subqueries, and normalization from 1NF to BCNF.',
    estimatedHours: '5.0',
    sequenceOrder: 2,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000340',
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    moduleNumber: 3,
    title: 'Transactions, Concurrency Control & Indexing',
    description: 'ACID guarantees, serializability, lock protocols, and B-tree storage indexing.',
    estimatedHours: '5.0',
    sequenceOrder: 3,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
];

export const demoCurriculumSessions: NewCurriculumSession[] = [
  {
    id: DEMO_IDS.SESSION_DBMS_1,
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    moduleId: DEMO_IDS.MODULE_DBMS_1,
    unitId: null,
    sessionNumber: 1,
    title: 'Introduction to Relational Databases & Schema Design',
    sessionType: 'THEORY',
    durationHours: '1.0',
    sequenceOrder: 1,
    prerequisites: ['Basic set theory', 'Discrete mathematics principles'],
    pedagogicalNotes: 'Emphasize distinction between logical relational schema and physical file storage.',
    sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 2',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: DEMO_IDS.SESSION_DBMS_2,
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    moduleId: DEMO_IDS.MODULE_DBMS_1,
    unitId: null,
    sessionNumber: 2,
    title: 'Relational Keys, Foreign Key Integrity & Nullability',
    sessionType: 'THEORY',
    durationHours: '1.0',
    sequenceOrder: 2,
    prerequisites: ['Session 1: Introduction to Relational Databases'],
    pedagogicalNotes: 'Clarify common student misconceptions regarding candidate keys vs primary keys.',
    sourceReference: 'Silberschatz, Korth, Sudarshan: Chapter 3',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
];

export const demoCurriculumTopics: NewCurriculumTopic[] = [
  {
    id: '00000000-0000-4000-a000-000000000350',
    sessionId: DEMO_IDS.SESSION_DBMS_1,
    unitId: null,
    topicNumber: 1,
    title: 'The Relational Model: Relations, Attributes, and Tuples',
    description: 'Mathematical definitions of relations as subsets of Cartesian products.',
    sequenceOrder: 1,
    subtopics: [
      { title: 'Domains and Atomic Attribute Types', sequence: 1 },
      { title: 'Relation Schema vs Relation Instance', sequence: 2 },
    ],
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000351',
    sessionId: DEMO_IDS.SESSION_DBMS_1,
    unitId: null,
    topicNumber: 2,
    title: 'Integrity Constraints & Referential Integrity',
    description: 'Domain constraints, entity integrity, and foreign key reference rules.',
    sequenceOrder: 2,
    subtopics: [
      { title: 'Primary Key and Unique Constraints', sequence: 1 },
      { title: 'Foreign Keys and Cascade Update / Delete Semantics', sequence: 2 },
    ],
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
];

export const demoCurriculumLearningOutcomes: NewCurriculumLearningOutcome[] = [
  {
    id: '00000000-0000-4000-a000-000000000360',
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    sessionId: DEMO_IDS.SESSION_DBMS_1,
    outcomeCode: 'LO-1.1',
    description: 'Differentiate between relation schemas and relation instances.',
    bloomLevel: 'UNDERSTAND',
    sequenceOrder: 1,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000361',
    curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
    sessionId: DEMO_IDS.SESSION_DBMS_1,
    outcomeCode: 'LO-1.2',
    description: 'Model relational schemas with comprehensive primary and foreign key constraints.',
    bloomLevel: 'APPLY',
    sequenceOrder: 2,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
];

// ============================================================================
// 6. DEMO SESSION CONTENT (v1.0 FINALIZED)
// ============================================================================

export const demoSessionContent: NewSessionContent = {
  id: DEMO_IDS.SESSION_CONTENT_DBMS_1,
  instituteId: DEMO_IDS.INSTITUTE,
  subjectId: DEMO_IDS.SUBJECT_DBMS,
  curriculumSessionId: DEMO_IDS.SESSION_DBMS_1,
  sessionType: 'THEORY',
  status: 'FINALIZED',
  currentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
  finalizedVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
  isCompleted: true,
  completedAt: new Date('2026-01-01T00:00:00Z'),
  completedBy: DEMO_IDS.FACULTY_USER,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoSessionContentVersion: NewSessionContentVersion = {
  id: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
  sessionContentId: DEMO_IDS.SESSION_CONTENT_DBMS_1,
  versionNumber: '1.0',
  versionMajor: 1,
  versionMinor: 0,
  status: 'FINALIZED',
  isAuthoritative: true,
  curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  reviewStatus: 'UP_TO_DATE',
  reviewReason: null,
  totalPlannedMinutes: 60,
  structureSnapshot: {
    sessionTitle: 'Introduction to Relational Databases & Schema Design',
    totalMinutes: 60,
    sectionsCount: 7,
    learningOutcomes: [
      'Differentiate between relation schemas and relation instances.',
      'Model relational schemas with comprehensive primary and foreign key constraints.',
    ],
  },
  validationFindings: [],
  qualityScore: 100,
  aiModel: 'gemini-2.5-flash',
  promptId: 'SESSION_CONTENT_THEORY_V1',
  promptVersion: '1.0.0',
  generationDurationMs: 3800,
  createdBy: DEMO_IDS.FACULTY_USER,
  finalizedBy: DEMO_IDS.FACULTY_USER,
  finalizedAt: new Date('2026-01-01T00:00:00Z'),
  lockedAt: new Date('2026-01-01T00:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoTheoryContentSections: NewTheoryContentSection[] = [
  {
    id: '00000000-0000-4000-a000-000000000421',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 1,
    sectionType: 'OPENING',
    title: 'Session Welcome & Academic Motivation',
    estimatedMinutes: 5,
    spokenScript:
      'Welcome everyone to Database Management Systems. Today marks the start of our journey into how mission-critical software safely stores, structures, and retrieves information. Before modern relational databases, organizations relied on flat file systems where data corruption, inconsistency, and concurrency conflicts were rampant. Today, we examine how Edgar F. Codd revolutionized computing by introducing the Relational Model.',
    instructorPrompts: [
      'Think about an e-commerce website: what happens if two shoppers purchase the last available item at the exact same millisecond without a database concurrency engine?',
    ],
    expectedResponses: [
      'One order succeeds while the other fails cleanly, or both orders deduct inventory incorrectly leading to overselling.',
    ],
    misconceptions: [
      'Students frequently assume database software is merely a spreadsheet program with a web API.',
    ],
    boardWork: 'Timeline: 1960s Flat Files -> 1970 E.F. Codd Relational Model -> 1980s SQL Standard -> Present Cloud RDBMS',
    sequenceOrder: 1,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000422',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 2,
    sectionType: 'LEARNING_OUTCOMES',
    title: 'Curriculum Learning Outcomes Overview',
    estimatedMinutes: 5,
    spokenScript:
      'By the end of this hour, you will be able to distinguish clearly between a relation schema and a relation instance, explain the mathematical foundation of tuples and domains, and formulate primary and foreign key constraints that preserve referential integrity.',
    instructorPrompts: ['Who can define what the word "schema" signifies in software engineering?'],
    expectedResponses: ['The structural blueprint or metadata definition of the data, as opposed to the data values themselves.'],
    misconceptions: [],
    boardWork: 'Target Outcomes: 1. Schema vs Instance | 2. Entity Integrity | 3. Referential Integrity',
    sequenceOrder: 2,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000423',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 3,
    sectionType: 'TOPIC_INTRO',
    title: 'The Relational Model Foundation: Relations, Attributes & Tuples',
    estimatedMinutes: 10,
    spokenScript:
      'Let us formalize the vocabulary. In relational theory, a table is formally termed a Relation. Each column represents an Attribute, which is bound to a specific Domain of atomic values. Each row is called a Tuple. Crucially, in a mathematical relation, tuples are unordered and must be distinct.',
    instructorPrompts: ['Why does relational theory insist that duplicate rows cannot exist in a pure relation?'],
    expectedResponses: ['Because a relation is mathematically defined as a set of tuples, and mathematical sets cannot contain duplicate elements.'],
    misconceptions: ['Thinking SQL tables and pure relational algebra relations are 100% identical; SQL tables are multisets (bags) that permit duplicate rows unless constrained.'],
    boardWork: 'Relation R(A1: D1, A2: D2, ... An: Dn) \nTuple t in R is an ordered list of n values: <v1, v2, ..., vn>',
    sequenceOrder: 3,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000424',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 4,
    sectionType: 'CONCEPT_EXPLANATION',
    title: 'Keys & Referential Integrity Constraints',
    estimatedMinutes: 15,
    spokenScript:
      'To enforce identity, every relation must possess a Candidate Key: a minimal superkey that uniquely identifies every tuple. The database designer selects one candidate key to serve as the Primary Key. The Entity Integrity constraint states that no primary key attribute may ever contain a NULL value. Furthermore, when one relation references another, it utilizes a Foreign Key. The Referential Integrity constraint dictates that any value appearing in a foreign key column must either match an existing primary key value in the referenced relation, or be entirely NULL.',
    instructorPrompts: [
      'What happens when we attempt to delete a record from a parent table that is still referenced by child records?',
    ],
    expectedResponses: [
      'The RDBMS raises a foreign key violation error unless ON DELETE CASCADE or ON DELETE SET NULL was explicitly configured.',
    ],
    misconceptions: [
      'Believing foreign keys can only reference another table; self-referencing foreign keys (e.g., employee manager_id referencing employee_id) are common.',
    ],
    boardWork: 'Parent Table: Departments(dept_id [PK], name)\nChild Table: Employees(emp_id [PK], name, dept_id [FK -> Departments.dept_id])',
    sequenceOrder: 4,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000425',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 5,
    sectionType: 'INTERACTION_QA',
    title: 'Socratic Check: Nullability & Orphan Records',
    estimatedMinutes: 10,
    spokenScript:
      'Let us explore a thought experiment. Suppose our Employees table has a foreign key to Departments. Can an employee have a NULL department_id? What does this mean in business terms? And what would happen if the department was deleted?',
    instructorPrompts: [
      'Can a foreign key be NULL? Why or why not?',
      'If an employee record has a NULL department_id, is referential integrity violated?',
    ],
    expectedResponses: [
      'Yes, foreign keys can be NULL unless declared with NOT NULL. It models optional associations (e.g., a newly hired employee who has not yet been assigned to a department).',
      'No, referential integrity is satisfied because the foreign key is either valid or NULL.',
    ],
    misconceptions: [
      'Believing foreign keys must always be mandatory and non-null.',
    ],
    boardWork: 'Foreign Key Rule: FK value in Child MUST exist in Parent PK, OR FK IS NULL.',
    sequenceOrder: 5,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000426',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 6,
    sectionType: 'RECAP',
    title: 'Session Synthesis & Concept Consolidation',
    estimatedMinutes: 10,
    spokenScript:
      'To consolidate today: We learned that a Relation is a mathematical set of tuples over atomic domains. A Schema is the permanent metadata blueprint, while an Instance is the transient snapshot of records at a given moment. We established the two foundational integrity rules: Entity Integrity protects primary keys from being NULL, while Referential Integrity guarantees child rows never point to phantom parents.',
    instructorPrompts: ['In one sentence, what is the core purpose of referential integrity?'],
    expectedResponses: ['To prevent orphan records and maintain consistency between related tables across the database.'],
    misconceptions: [],
    boardWork: 'Summary Triangle: Schema (Blueprint) -> Instance (Data) -> Constraints (Integrity Enforcement)',
    sequenceOrder: 6,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
  {
    id: '00000000-0000-4000-a000-000000000427',
    sessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
    sectionNumber: 7,
    sectionType: 'CLOSING',
    title: 'Action Items & Next Session Preview',
    estimatedMinutes: 5,
    spokenScript:
      'Thank you for your active participation today. Please review the participant notes package generated for this session on your student portal. In our next session, we will put this theory into practice by writing SQL Data Definition Language (DDL) scripts to construct tables, check constraints, and indexes. Have a great day!',
    instructorPrompts: ['Download the Session 1 study notes and inspect the schema diagrams.'],
    expectedResponses: [],
    misconceptions: [],
    boardWork: 'Next Session: SQL DDL, CREATE TABLE, ALTER TABLE, and Constraints',
    sequenceOrder: 7,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  },
];

// ============================================================================
// 7. DEMO SESSION COMPLETION RECORD
// ============================================================================

export const demoSessionCompletion: NewSessionCompletion = {
  id: DEMO_IDS.SESSION_COMPLETION_DBMS_1,
  instituteId: DEMO_IDS.INSTITUTE,
  subjectId: DEMO_IDS.SUBJECT_DBMS,
  curriculumSessionId: DEMO_IDS.SESSION_DBMS_1,
  curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  finalizedSessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
  completedBy: DEMO_IDS.FACULTY_USER,
  completedAt: new Date('2026-01-01T00:00:00Z'),
  metadata: {
    deliveryMode: 'IN_PERSON_LECTURE',
    actualMinutes: 58,
    attendanceCount: 42,
  },
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

// ============================================================================
// 8. DEMO PARTICIPANT NOTES (v1.0 FINALIZED)
// ============================================================================

const demoParticipantNotesTree: TheoryParticipantNotesTree = {
  sessionTitle: 'Introduction to Relational Databases & Schema Design',
  sessionNumber: 1,
  sessionType: 'THEORY',
  learningObjectives: [
    'Differentiate between relation schemas and relation instances.',
    'Model relational schemas with comprehensive primary and foreign key constraints.',
  ],
  sections: [
    {
      sectionNumber: 1,
      title: 'The Relational Model Foundation',
      summary:
        'A comprehensive review of Edgar F. Codd relational model, defining relations as mathematical sets of tuples over atomic attribute domains.',
      keyConcepts: [
        {
          concept: 'Relation Schema',
          definition: 'The structural blueprint or metadata specification of a relation.',
          explanation: 'Denoted as R(A1, A2, ... An), it defines attribute names and domain constraints.',
          examples: ['Students(student_id, full_name, email, gpa)'],
        },
        {
          concept: 'Relation Instance',
          definition: 'The concrete set of tuples residing in a relation at a specific moment in time.',
          explanation: 'Instances change dynamically through INSERT, UPDATE, and DELETE operations, while the schema remains stable.',
        },
      ],
      boardWorkSummary: 'R(A1: D1, ... An: Dn) -> Unordered set of distinct tuples',
      commonMisconceptions: [
        'Assuming SQL tables and pure relations are identical; SQL allows duplicate rows unless DISTINCT or PK is specified.',
      ],
      takeaways: [
        'Relations are mathematically grounded in set theory.',
        'Tuples in a relation possess no intrinsic ordering.',
      ],
    },
    {
      sectionNumber: 2,
      title: 'Integrity Constraints & Referential Integrity',
      summary:
        'Detailed analysis of candidate keys, primary keys, and referential integrity constraints governing relational databases.',
      keyConcepts: [
        {
          concept: 'Candidate Key',
          definition: 'A minimal superkey whose attributes uniquely identify every tuple.',
          explanation: 'Minimality implies no proper subset of the key attributes is itself a superkey.',
        },
        {
          concept: 'Entity Integrity',
          definition: 'The rule requiring that no primary key column may contain a NULL value.',
          explanation: 'Ensures reliable tuple identity and prevents ambiguous indexing.',
        },
        {
          concept: 'Referential Integrity',
          definition: 'Constraint requiring foreign key values to match an existing primary key value in the target table or be NULL.',
          explanation: 'Prevents orphan child tuples and dangling references.',
          examples: ['Enrollments.student_id REFERENCES Students.id'],
        },
      ],
      boardWorkSummary: 'Child.FK -> Parent.PK (Or Child.FK IS NULL)',
      commonMisconceptions: [
        'Believing foreign keys can never be NULL. Nullable foreign keys model valid optional associations.',
      ],
      takeaways: [
        'Entity integrity guarantees every entity has a unique identity.',
        'Referential integrity preserves relational consistency across parent and child tables.',
      ],
    },
  ],
  sessionRecap:
    'This foundational session established the core principles of the relational model. We defined relations, attributes, domains, and tuples, and formulated the two essential integrity rules: Entity Integrity and Referential Integrity.',
  keyTakeaways: [
    'Relations are mathematical sets of tuples with distinct identities and atomic values.',
    'Primary keys uniquely identify tuples and cannot contain NULL values.',
    'Foreign keys preserve cross-table referential integrity and prevent orphan records.',
    'Nullable foreign keys represent valid optional relationships.',
  ],
};

const packagingOptions = {
  notes: demoParticipantNotesTree,
  subjectName: 'Database Management Systems',
  subjectCode: 'CS-301',
  instituteName: 'NGTA Demo Institute of Technology',
  versionNumber: '1.0',
  sourceContentVersionNumber: '1.0',
  completedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoParticipantNotesMarkdown = generateParticipantNotesMarkdown(packagingOptions);
export const demoParticipantNotesHtml = generateParticipantNotesHtml(packagingOptions);
export const demoParticipantNotesChecksum = crypto
  .createHash('sha256')
  .update(demoParticipantNotesMarkdown, 'utf8')
  .digest('hex');

export const demoParticipantNote: NewParticipantNote = {
  id: DEMO_IDS.PARTICIPANT_NOTE_DBMS_1,
  instituteId: DEMO_IDS.INSTITUTE,
  subjectId: DEMO_IDS.SUBJECT_DBMS,
  curriculumSessionId: DEMO_IDS.SESSION_DBMS_1,
  sessionType: 'THEORY',
  status: 'FINALIZED',
  currentVersionId: DEMO_IDS.PARTICIPANT_NOTE_VERSION_DBMS_1,
  finalizedVersionId: DEMO_IDS.PARTICIPANT_NOTE_VERSION_DBMS_1,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

export const demoParticipantNoteVersion: NewParticipantNoteVersion = {
  id: DEMO_IDS.PARTICIPANT_NOTE_VERSION_DBMS_1,
  participantNoteId: DEMO_IDS.PARTICIPANT_NOTE_DBMS_1,
  versionNumber: '1.0',
  versionMajor: 1,
  versionMinor: 0,
  status: 'FINALIZED',
  isAuthoritative: true,
  finalizedSessionContentVersionId: DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1,
  curriculumVersionId: DEMO_IDS.CURRICULUM_VERSION_DBMS,
  contentSnapshot: demoParticipantNotesTree,
  markdownContent: demoParticipantNotesMarkdown,
  documentMetadata: {
    wordCount: 850,
    generatedAt: '2026-01-01T00:00:00Z',
    format: 'MARKDOWN',
  },
  checksum: demoParticipantNotesChecksum,
  validationFindings: [],
  qualityScore: 100,
  aiModel: 'gemini-2.5-flash',
  promptId: 'PARTICIPANT_NOTES_THEORY_V1',
  promptVersion: '1.0.0',
  generationDurationMs: 3100,
  isStale: false,
  staleReason: null,
  createdBy: DEMO_IDS.FACULTY_USER,
  finalizedBy: DEMO_IDS.FACULTY_USER,
  finalizedAt: new Date('2026-01-01T00:00:00Z'),
  lockedAt: new Date('2026-01-01T00:00:00Z'),
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};
