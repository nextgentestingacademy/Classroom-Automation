import { z } from 'zod';
import { validateAcademicSubject } from './academic-subject-validator';

export type UniversalSubjectType =
  | 'PROGRAMMING'
  | 'LANGUAGE_LEARNING'
  | 'SOFTWARE_TESTING'
  | 'DATABASE'
  | 'NETWORKING'
  | 'MATHEMATICS'
  | 'SCIENCE'
  | 'MANAGEMENT'
  | 'COMMERCE'
  | 'ARTS'
  | 'MUSIC'
  | 'DESIGN'
  | 'COMMUNICATION'
  | 'PROFESSIONAL_SKILLS'
  | 'PRACTICAL_TRAINING'
  | 'OTHER';

export type LearnerLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface SubjectUnderstanding {
  subjectName: string;
  subjectDescription?: string;
  domain: string;
  subDomain: string;
  subjectType: UniversalSubjectType;
  learnerLevel: LearnerLevel;
  learnerBackground: string;
  purpose: string;
  prerequisiteKnowledge: string[];
  coreCompetencies: string[];
  intermediateCompetencies: string[];
  advancedCompetencies: string[];
  theoryCompetencies: string[];
  practicalCompetencies: string[];
  technologyContext: {
    tools: string[];
    platform?: string;
    programmingLanguage?: string;
    languageVersion?: string;
    frameworkLibrary?: string;
    runtimeCompiler?: string;
    devEnvironment?: string;
    ecosystem: string;
  };
  pedagogicalApproach: string;
  progressionStrategy: string;
  expectedOutcomes: string[];
  pedagogicalStages: {
    stageNumber: number;
    title: string;
    description: string;
    bloomLevel: 'REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE';
    sampleTopics: string[];
    practicalExerciseFocus: string[];
  }[];
}

export interface AnalyzeSubjectInput {
  subjectName: string;
  subjectDescription?: string | null;
  subjectCode?: string | null;
  department?: string | null;
  degree?: string | null;
  academicYear?: string | number | null;
  semester?: string | number | null;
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

/**
 * Derives comprehensive SubjectUnderstanding dynamically for ANY subject.
 * Eliminates all generic academic filler across all domains.
 */
export function deriveSubjectUnderstanding(input: AnalyzeSubjectInput): SubjectUnderstanding {
  const name = (input.subjectName || '').trim();
  const validation = validateAcademicSubject(name, input.subjectDescription);
  if (!validation.valid) {
    throw new Error(validation.error || 'The subject or curriculum request does not appear to represent a valid academic topic. Please enter a meaningful subject name or refine the subject description.');
  }

  const lower = name.toLowerCase();
  const tech = input.technologyContext || {};
  const dept = (input.department || '').toLowerCase();
  const degree = (input.degree || '').toLowerCase();

  // 1. Determine Learner Level
  let learnerLevel: LearnerLevel = 'INTERMEDIATE';
  let learnerBackground = 'Undergraduate degree students with standard prerequisites.';

  const isBeginner =
    /beginner|beginners|introduction|introductory|fundamental|fundamentals|basics|elementary|starter|foundation|for beginners/i.test(lower) ||
    /year 1|first year|fy|sem 1|sem 2|semester 1|semester 2/i.test(`${input.academicYear || ''} ${input.semester || ''} ${dept} ${degree}`);

  const isAdvanced =
    /advanced|expert|distributed|applied|enterprise|deep|specialized|master|msc|m\.tech/i.test(lower) ||
    /year 3|year 4|final year|third year|ty|sem 5|sem 6|sem 7|sem 8/i.test(`${input.academicYear || ''} ${input.semester || ''} ${dept} ${degree}`);

  if (isBeginner) {
    learnerLevel = 'BEGINNER';
    learnerBackground = 'Introductory learners with minimal or no prior formal training in this subject.';
  } else if (isAdvanced) {
    learnerLevel = 'ADVANCED';
    learnerBackground = 'Advanced practitioners or upper-division students with prior foundational competence.';
  }

  // 2. Identify Subject Type & Domain
  let subjectType: UniversalSubjectType = 'OTHER';
  let domain = 'General Education';
  let subDomain = 'Interdisciplinary Studies';

  // Language Learning Check
  const languagePattern = /french|german|spanish|japanese|mandarin|chinese|italian|russian|arabic|hindi|sanskrit|english|korean|portuguese|language acquisition|foreign language|esl/i;
  // Programming & Computing Checks
  const programmingPattern = /programming|coding|algorithm|data structure|c programming|using c|in c|java|python|c\+\+|cpp|javascript|typescript|c#|rust|golang|software development/i;
  const testingPattern = /testing|quality assurance|stqa|qa engineering|test automation|software quality/i;
  const dbPattern = /database|dbms|sql|rdbms|data modeling|nosql|relational database/i;
  const netPattern = /network|networking|tcp|telecom|packet|cisco|switch|routing|lan|wan|wireshark/i;
  // Non-computing Domains
  const photoPattern = /photography|camera|photojournalism|cinematography|portraiture|digital photo/i;
  const musicPattern = /music|vocal|instrumental|classical music|raga|harmony|melody|guitar|piano|violin|sound engineering/i;
  const artsPattern = /art|painting|drawing|sketching|sculpture|ceramics|ceramic art|illustration|calligraphy/i;
  const designPattern = /design|graphic design|ui\/ux|user experience|industrial design|interior design|typography/i;
  const commPattern = /communication|public speaking|journalism|media studies|rhetoric|interpersonal communication/i;
  const mathPattern = /mathematics|calculus|linear algebra|statistics|discrete math|probability|differential equations/i;
  const sciencePattern = /physics|chemistry|biology|astronomy|geology|environmental science|biochemistry/i;
  const mgmtPattern = /management|business administration|project management|marketing|human resources|organizational behavior/i;
  const commercePattern = /accounting|finance|economics|banking|taxation|financial management/i;

  if (languagePattern.test(lower)) {
    subjectType = 'LANGUAGE_LEARNING';
    domain = 'Languages & Linguistics';
    subDomain = lower.includes('french')
      ? 'French Language Acquisition'
      : lower.includes('german')
      ? 'German Language Acquisition'
      : lower.includes('spanish')
      ? 'Spanish Language Acquisition'
      : 'Foreign Language Acquisition';
  } else if (programmingPattern.test(lower) || tech.programmingLanguage) {
    if (/data structure|algorithm|dsa/i.test(lower)) {
      subjectType = 'PROGRAMMING';
      domain = 'Computer Science & Software Engineering';
      subDomain = 'Algorithms & Data Structures';
    } else {
      subjectType = 'PROGRAMMING';
      domain = 'Computer Science & Software Engineering';
      subDomain = 'Software Construction & Programming Fundamentals';
    }
  } else if (testingPattern.test(lower)) {
    subjectType = 'SOFTWARE_TESTING';
    domain = 'Software Engineering';
    subDomain = 'Software Verification & Quality Assurance';
  } else if (dbPattern.test(lower)) {
    subjectType = 'DATABASE';
    domain = 'Data Engineering & Systems';
    subDomain = 'Relational Database Management Systems';
  } else if (netPattern.test(lower)) {
    subjectType = 'NETWORKING';
    domain = 'Computer Systems & Telecommunications';
    subDomain = 'Computer Networks & Internet Protocols';
  } else if (photoPattern.test(lower)) {
    subjectType = 'ARTS';
    domain = 'Visual Arts & Media';
    subDomain = 'Digital Photography & Imaging';
  } else if (musicPattern.test(lower)) {
    subjectType = 'MUSIC';
    domain = 'Performing Arts';
    subDomain = 'Music Theory & Instrumental/Vocal Performance';
  } else if (artsPattern.test(lower)) {
    subjectType = 'ARTS';
    domain = 'Visual Arts & Fine Crafts';
    subDomain = 'Fine Arts & Studio Practice';
  } else if (designPattern.test(lower)) {
    subjectType = 'DESIGN';
    domain = 'Applied Arts & Design';
    subDomain = 'Visual & Interactive Design';
  } else if (commPattern.test(lower)) {
    subjectType = 'COMMUNICATION';
    domain = 'Humanities & Social Sciences';
    subDomain = 'Professional & Interpersonal Communication';
  } else if (mathPattern.test(lower)) {
    subjectType = 'MATHEMATICS';
    domain = 'Mathematical & Computational Sciences';
    subDomain = 'Pure & Applied Mathematics';
  } else if (sciencePattern.test(lower)) {
    subjectType = 'SCIENCE';
    domain = 'Natural Sciences';
    subDomain = 'Empirical & Scientific Inquiry';
  } else if (mgmtPattern.test(lower)) {
    subjectType = 'MANAGEMENT';
    domain = 'Business & Administrative Sciences';
    subDomain = 'Strategic & Operational Management';
  } else if (commercePattern.test(lower)) {
    subjectType = 'COMMERCE';
    domain = 'Commerce & Financial Studies';
    subDomain = 'Financial Accounting & Economics';
  }

  // 3. Infer Subject Purpose (What learner will DO after completing)
  let purpose = `Demonstrate foundational knowledge and practical skills in ${name}.`;
  let pedagogicalApproach = 'Concept presentation, guided practical exploration, and progressive competency mastery.';
  let progressionStrategy = 'From foundational concepts to applied techniques and integrated project delivery.';

  if (subjectType === 'LANGUAGE_LEARNING') {
    purpose = `Communicate effectively in introductory ${name}, comprehend essential vocabulary, construct basic sentences, engage in everyday dialogues, and develop functional reading and writing skills.`;
    pedagogicalApproach = 'Communicative language teaching (CLT) combining phonetics drills, situational dialogues, vocabulary building, and cultural immersion.';
    progressionStrategy = 'Pronunciation and greetings -> Essential vocabulary and grammar -> Everyday conversation and reading -> Situational dialogues and role-play.';
  } else if (subjectType === 'PROGRAMMING') {
    const lang = tech.programmingLanguage || (lower.includes('c') ? 'C' : lower.includes('java') ? 'Java' : lower.includes('python') ? 'Python' : 'programming languages');
    purpose = `Solve computational problems, write clean, robust code in ${lang}, utilize fundamental control structures and data aggregates, debug code systematically, and construct modular applications.`;
    pedagogicalApproach = 'Problem-driven programming instruction with live coding, algorithm analysis, and hands-on laboratory exercises.';
    progressionStrategy = 'Syntax, types and I/O -> Control structures and loops -> Modular functions -> Data structures and memory -> Persistent storage and synthesis.';
  } else if (subjectType === 'SOFTWARE_TESTING') {
    purpose = 'Formulate comprehensive test strategies, design white-box and black-box test suites, execute manual and automated tests, triage defects, and enforce quality criteria across the software lifecycle.';
    pedagogicalApproach = 'Analytical defect modeling, specification-based test design, and automated test execution.';
    progressionStrategy = 'Testing fundamentals and defect lifecycles -> Test design techniques -> Automated execution -> Quality metrics and CI/CD gates.';
  } else if (subjectType === 'NETWORKING') {
    purpose = 'Analyze network architectures, configure addressing and subnets, trace protocol encapsulation, evaluate routing and switching behaviors, and troubleshoot network connectivity.';
    pedagogicalApproach = 'Top-down protocol analysis combined with packet capture inspection and network topology simulation.';
    progressionStrategy = 'Physical topologies and reference models -> Data link and LAN switching -> IP addressing and subnetting -> Routing and transport -> Security and troubleshooting.';
  } else if (subjectType === 'ARTS' && photoPattern.test(lower)) {
    purpose = 'Operate manual camera controls, balance the exposure triangle (aperture, shutter speed, ISO), compose visual frames using compositional guidelines, control natural and artificial lighting, and produce edited photographic work.';
    pedagogicalApproach = 'Studio shooting assignments, exposure bracket testing, composition critiques, and digital darkroom processing.';
    progressionStrategy = 'Camera anatomy and exposure fundamentals -> Optics and depth of field -> Compositional geometry -> Lighting and genres -> Editing and portfolio creation.';
  } else if (subjectType === 'MUSIC') {
    purpose = 'Identify musical pitches and rhythms, execute foundational scales and melodic phrases, interpret notation/solfege, and perform expressive musical pieces.';
    pedagogicalApproach = 'Aural training, rhythmic ear drills, technique exercises, and repertoire performance.';
    progressionStrategy = 'Sound foundations and ear training -> Rhythm, meter, and scales -> Melodic articulation -> Repertoire interpretation -> Ensemble and solo performance.';
  }

  // 4. Derive Competencies and Forbidden Terms
  const tools: string[] = [];
  const forbiddenTerms: string[] = [
    'architectural invariants',
    'behavioral protocols',
    'state synchronization',
    'formal modeling techniques',
    'domain taxonomy',
    'component classification',
    'interaction workflows',
    'process models',
    'baseline standards',
    'definitions and scope',
    'operating models',
  ];

  if (subjectType === 'LANGUAGE_LEARNING') {
    tools.push('Audio listening labs', 'Pronunciation flashcards', 'Dialogue role-play scripts', 'Bilingual dictionary');
    forbiddenTerms.push('compiler', 'pointer', 'malloc', 'sql', 'tcp', 'git', 'ci/cd', 'docker', 'unit testing');
  } else if (subjectType === 'PROGRAMMING') {
    if (tech.programmingLanguage === 'C' || /using c|in c|c programming/i.test(lower)) {
      tools.push('GCC / Clang Compiler', 'GDB Debugger', 'Make', 'Standard C Library');
      forbiddenTerms.push('javascript', 'npm', 'node', 'react', 'jest', 'spring boot', 'jvm', 'package.json');
    } else if (tech.programmingLanguage === 'Java' || /java/i.test(lower)) {
      tools.push('JDK 25.0.1', 'javac', 'Maven / Gradle', 'JUnit 5');
      forbiddenTerms.push('javascript', 'npm', 'node', 'react', 'jest', 'express', 'package.json', 'yarn');
    }
  } else if (subjectType === 'NETWORKING') {
    tools.push('Wireshark', 'Cisco Packet Tracer', 'ping', 'traceroute', 'netstat');
    forbiddenTerms.push('java virtual machine', 'c pointer', 'react component', 'sql select', 'npm install');
  } else if (subjectType === 'ARTS' && photoPattern.test(lower)) {
    tools.push('Digital Camera (DSLR/Mirrorless)', 'Prime / Zoom Lenses', 'Tripod', 'RAW Editing Software (Lightroom/Darktable)');
    forbiddenTerms.push('compiler', 'database schema', 'rest api', 'polymorphism', 'routing table');
  }

  // 5. Generate Dynamic Pedagogical Stages Based on Subject Understanding
  const pedagogicalStages = buildDynamicStages(name, subjectType, learnerLevel, lower);

  // 6. Formulate Core Competencies
  const coreCompetencies = pedagogicalStages.flatMap((s) => s.sampleTopics.slice(0, 2));
  const expectedOutcomes = [
    `Explain and apply fundamental principles of ${name}.`,
    `Demonstrate hands-on execution and problem-solving appropriate for ${learnerLevel.toLowerCase()} learners.`,
    `Analyze, evaluate, and troubleshoot common challenges in ${name}.`,
    `Synthesize acquired knowledge into an integrated real-world project or practical demonstration.`,
  ];

  return {
    subjectName: name,
    subjectDescription: input.department ? `Accredited course in ${input.department}` : undefined,
    domain,
    subDomain,
    subjectType,
    learnerLevel,
    learnerBackground,
    purpose,
    prerequisiteKnowledge: learnerLevel === 'BEGINNER' ? ['None (General secondary education)'] : ['Foundational course prerequisites'],
    coreCompetencies,
    intermediateCompetencies: coreCompetencies.slice(2, 6),
    advancedCompetencies: coreCompetencies.slice(6),
    theoryCompetencies: coreCompetencies,
    practicalCompetencies: pedagogicalStages.flatMap((s) => s.practicalExerciseFocus),
    technologyContext: {
      tools,
      platform: tech.toolPlatform || undefined,
      programmingLanguage: tech.programmingLanguage || undefined,
      languageVersion: tech.languageVersion || undefined,
      frameworkLibrary: tech.frameworkLibrary || undefined,
      runtimeCompiler: tech.runtimeCompiler || undefined,
      devEnvironment: tech.devEnvironment || undefined,
      ecosystem: tools.join(', ') || 'Standard Academic Environment',
    },
    pedagogicalApproach,
    progressionStrategy,
    expectedOutcomes,
    pedagogicalStages,
  };
}

export function getForbiddenTermsForSubject(understanding: SubjectUnderstanding): string[] {
  const generic = [
    'architectural invariants',
    'behavioral protocols',
    'state synchronization',
    'formal modeling techniques',
    'domain taxonomy',
    'component classification',
    'interaction workflows',
    'process models',
    'baseline standards',
    'definitions and scope',
    'operating models',
  ];

  if (understanding.subjectType === 'LANGUAGE_LEARNING') {
    return [...generic, 'compiler', 'pointer', 'malloc', 'sql', 'tcp', 'git', 'ci/cd', 'docker', 'unit testing'];
  }
  if (understanding.subjectType === 'PROGRAMMING') {
    const lang = understanding.technologyContext.programmingLanguage?.toLowerCase() || '';
    if (lang === 'c') {
      return [...generic, 'javascript', 'npm', 'node', 'react', 'jest', 'spring boot', 'jvm', 'package.json'];
    }
    if (lang === 'java') {
      return [...generic, 'javascript', 'npm', 'node', 'react', 'jest', 'express', 'package.json', 'yarn'];
    }
  }
  if (understanding.subjectType === 'ARTS') {
    return [...generic, 'compiler', 'database schema', 'rest api', 'polymorphism', 'routing table'];
  }
  return generic;
}

function buildDynamicStages(
  name: string,
  type: UniversalSubjectType,
  level: LearnerLevel,
  lower: string
) {
  if (type === 'LANGUAGE_LEARNING') {
    const isFrench = lower.includes('french');
    return [
      {
        stageNumber: 1,
        title: isFrench ? 'French Alphabet, Sounds & Everyday Greetings' : 'Alphabet, Sounds & Everyday Greetings',
        description: 'Phonetics, basic pronunciation rules, formal and informal greetings, introductions, and courtesy expressions.',
        bloomLevel: 'REMEMBER' as const,
        sampleTopics: isFrench
          ? ['French Alphabet & Nasal Vowel Sounds', 'Greetings, Salutations & Farewells (Bonjour, Au revoir)', 'Politeness & Courtesy Phrases (S\'il vous plaît, Merci)', 'Introducing Oneself (Je m\'appelle, Comment vous appelez-vous)']
          : ['Alphabet & Foundational Phonetics', 'Greetings & Basic Salutations', 'Courtesy & Essential Expressions', 'Introducing Oneself'],
        practicalExerciseFocus: ['Pronunciation & accent drills', 'Greeting role-play dialogues', 'Classroom introductions'],
      },
      {
        stageNumber: 2,
        title: isFrench ? 'Numbers, Calendar, Age & Personal Identity' : 'Numbers, Calendar & Personal Identity',
        description: 'Cardinal numbers, days of the week, months, asking and giving age, and basic personal profile information.',
        bloomLevel: 'UNDERSTAND' as const,
        sampleTopics: isFrench
          ? ['Cardinal Numbers 0 to 100', 'Days of the Week, Months & Seasons', 'Asking and Giving Age (Avoir + ans)', 'Nationalities, Professions & Identity']
          : ['Numbers & Counting', 'Days, Dates, and Seasons', 'Stating Age and Personal Information', 'Professions and Origin'],
        practicalExerciseFocus: ['Number spelling and bingo listening drill', 'Calendar date conversational exchanges', 'Personal identity card compilation'],
      },
      {
        stageNumber: 3,
        title: isFrench ? 'Grammar Foundations: Nouns, Articles & Essential Verbs' : 'Grammar Foundations: Articles, Gender & Core Verbs',
        description: 'Grammatical gender, definite/indefinite articles, core verbs (to be, to have), and basic negation.',
        bloomLevel: 'APPLY' as const,
        sampleTopics: isFrench
          ? ['Masculine & Feminine Noun Genders', 'Definite & Indefinite Articles (le, la, les, un, une, des)', 'Key Auxiliary Verbs: Être (to be) and Avoir (to have)', 'Simple Negation Structure (Ne ... pas)']
          : ['Noun Genders & Pluralization', 'Definite and Indefinite Articles', 'Core Auxiliary Verbs: To Be and To Have', 'Basic Sentence Negation'],
        practicalExerciseFocus: ['Article matching exercise', 'Conjugation oral drills', 'Transforming affirmative statements to negative'],
      },
      {
        stageNumber: 4,
        title: isFrench ? 'Family, Physical Descriptions & Regular -ER Verbs' : 'Family, Descriptions & Regular Verbs',
        description: 'Family members, descriptive adjectives, agreement rules, and present tense regular verb conjugations.',
        bloomLevel: 'APPLY' as const,
        sampleTopics: isFrench
          ? ['Family Vocabulary & Possessive Adjectives (mon, ma, mes)', 'Descriptive Adjectives & Gender Agreement', 'Present Tense Regular -ER Verbs (Parler, Habiter, Aimer)', 'Expressing Likes, Dislikes and Hobbies']
          : ['Family Members and Relationships', 'Descriptive Adjectives and Agreement', 'Present Tense Regular Verb Conjugation', 'Expressing Preferences and Hobbies'],
        practicalExerciseFocus: ['Family tree presentation dialogue', 'Describing people and personal attributes', 'Guided partner interview on hobbies'],
      },
      {
        stageNumber: 5,
        title: isFrench ? 'Everyday Life: Food, Dining, Directions & Situational Immersion' : 'Everyday Life: Dining, Directions & City Navigation',
        description: 'Ordering food and drinks in cafes, asking for and giving directions in the city, shopping, and situational dialogues.',
        bloomLevel: 'APPLY' as const,
        sampleTopics: isFrench
          ? ['Food Vocabulary, Meals & Partitive Articles (du, de la, des)', 'At the Café & Restaurant: Ordering Food and Paying', 'City Places, Asking for Directions & Prepositions of Place', 'Telling Time and Daily Schedule Routines']
          : ['Food and Beverage Vocabulary', 'Restaurant & Shopping Dialogue Scenarios', 'Asking For and Following Directions', 'Telling Time and Daily Activities'],
        practicalExerciseFocus: ['Restaurant order role-play simulation', 'Map navigation and direction giving exercise', 'Daily routine timeline presentation'],
      },
      {
        stageNumber: 6,
        title: isFrench ? 'Reading, Writing & Integrated Conversational Immersion' : 'Reading, Writing & Conversational Synthesis',
        description: 'Short paragraph reading comprehension, postcard/email writing, listening comprehension, and comprehensive conversational exchange.',
        bloomLevel: 'CREATE' as const,
        sampleTopics: isFrench
          ? ['Reading Short Authentic French Notices & Messages', 'Writing a Postcard or Casual Email to a Friend', 'Common Idiomatic Expressions & Cultural Etiquette', 'Integrated Oral Conversation: Vacation & Life Description']
          : ['Short Text Reading Comprehension', 'Basic Letter or Email Composition', 'Everyday Cultural Expressions', 'Comprehensive Final Conversational Dialogue'],
        practicalExerciseFocus: ['Reading comprehension quiz', 'Postcard writing exercise', 'Final pair conversational demonstration'],
      },
    ];
  }

  if (type === 'ARTS' && /photography/i.test(lower)) {
    return [
      {
        stageNumber: 1,
        title: 'Camera Mechanics & The Exposure Triangle',
        description: 'Camera types, sensor formats, shutter speed, aperture, and ISO sensitivity.',
        bloomLevel: 'UNDERSTAND' as const,
        sampleTopics: ['Camera Anatomy, Shutter, Sensor & Viewfinder', 'Aperture, F-Stops & Depth of Field Control', 'Shutter Speed, Motion Blur & High-Speed Freezing', 'ISO Sensitivity, Sensor Gain & Digital Noise'],
        practicalExerciseFocus: ['Manual exposure mode configuration', 'Aperture bracket shooting exercise', 'Shutter speed motion freeze test'],
      },
      {
        stageNumber: 2,
        title: 'Optics, Focal Lengths & Focusing Systems',
        description: 'Lens types (wide, standard, telephoto, prime), focal length distortion, autofocus modes, and manual focus accuracy.',
        bloomLevel: 'APPLY' as const,
        sampleTopics: ['Focal Length, Angle of View & Perspective Compression', 'Prime vs Zoom Lenses & Maximum Aperture', 'Autofocus Modes (Single, Continuous, Tracking)', 'Hyperfocal Distance & Depth of Field Calculation'],
        practicalExerciseFocus: ['Focal length comparison shooting', 'Selective focus and bokeh demonstration', 'Tracking moving subjects with continuous AF'],
      },
      {
        stageNumber: 3,
        title: 'Compositional Geometry & Visual Storytelling',
        description: 'Rule of thirds, leading lines, framing, negative space, symmetry, and visual balance.',
        bloomLevel: 'APPLY' as const,
        sampleTopics: ['Rule of Thirds & Golden Ratio Framing', 'Leading Lines, Diagonals & Eye Direction', 'Negative Space, Minimalism & Visual Weight', 'Point of View: High Angle, Eye Level & Low Angle'],
        practicalExerciseFocus: ['Leading lines architecture capture', 'Rule of thirds composition series', 'High vs low perspective comparison'],
      },
      {
        stageNumber: 4,
        title: 'Natural & Artificial Light Control',
        description: 'Golden hour, directional light, diffusers, reflectors, flash photography, and color temperature.',
        bloomLevel: 'ANALYZE' as const,
        sampleTopics: ['Quality of Light: Hard vs Soft Lighting', 'Golden Hour, Blue Hour & Midday Sun Adaptation', 'Reflectors, Diffusers & Fill Light Techniques', 'White Balance, Color Temperature & Kelvin Scale'],
        practicalExerciseFocus: ['Natural light portrait with reflector', 'Golden hour landscape shoot', 'White balance Kelvin tuning exercise'],
      },
      {
        stageNumber: 5,
        title: 'Photographic Genres: Portrait, Street & Landscape',
        description: 'Subject engagement, environmental portraiture, street candids, and landscape hyperfocal capture.',
        bloomLevel: 'CREATE' as const,
        sampleTopics: ['Environmental Portraiture & Posing Guidelines', 'Street Photography, Candids & Decisive Moments', 'Landscape Capture, Horizon Placement & Dynamic Range', 'Documentary Series & Visual Narrative'],
        practicalExerciseFocus: ['Outdoor portrait session', 'Urban street candid photo walk', 'Landscape panoramic bracket shoot'],
      },
      {
        stageNumber: 6,
        title: 'Digital Darkroom, RAW Processing & Portfolio Presentation',
        description: 'RAW development, exposure correction, color grading, sharpening, and portfolio curation.',
        bloomLevel: 'CREATE' as const,
        sampleTopics: ['RAW File Format vs JPEG & Non-Destructive Editing', 'Histogram Analysis, Tone Curves & Dynamic Range Recovery', 'Color Grading, HSL Adjustments & Sharpening', 'Final Portfolio Curation, Export Standards & Print Preparation'],
        practicalExerciseFocus: ['RAW exposure correction in editor', 'Color grading style application', 'Curating and presenting a 5-photograph final portfolio'],
      },
    ];
  }

  // Universal Fallback for any other arbitrary subject (Art, Music, Humanities, Business, Science, etc.)
  return [
    {
      stageNumber: 1,
      title: `Core Foundations & Essential Terminology of ${name}`,
      description: `Introduction to key definitions, foundational concepts, tools, materials, and safety or entry practices in ${name}.`,
      bloomLevel: 'UNDERSTAND' as const,
      sampleTopics: [
        `Fundamental Concepts and Evolution of ${name}`,
        `Key Terminology, Core Vocabulary and Basic Notations in ${name}`,
        `Primary Tools, Mediums, Instruments and Environment Setup for ${name}`,
        `Entry Principles, Baseline Guidelines and Foundational Standards`,
      ],
      practicalExerciseFocus: ['Initial environment/instrument setup', 'Baseline terminology and concept identification drill'],
    },
    {
      stageNumber: 2,
      title: `Fundamental Techniques & Primary Methods in ${name}`,
      description: `Primary operations, basic techniques, step-by-step methodologies, and foundational exercises in ${name}.`,
      bloomLevel: 'APPLY' as const,
      sampleTopics: [
        `Primary Techniques and Standard Operations in ${name}`,
        `Methodical Procedures and Working Practices`,
        `Guided Skill Exercises and Basic Practical Execution`,
        `Quality Checks and Technique Self-Correction`,
      ],
      practicalExerciseFocus: ['Guided technique execution', 'Hands-on basic skill practice session'],
    },
    {
      stageNumber: 3,
      title: `Intermediate Execution & Applied Workflows in ${name}`,
      description: `Multi-step execution, structural organization, practical workflows, and contextual application in ${name}.`,
      bloomLevel: 'APPLY' as const,
      sampleTopics: [
        `Intermediate Problem Solving and Method Combinations in ${name}`,
        `Structural Workflows and Process Sequence Management`,
        `Applied Domain Scenarios and Contextual Execution`,
        `Common Challenges, Adaptations and Practical Solutions`,
      ],
      practicalExerciseFocus: ['Multi-step practical scenario exercise', 'Applied domain challenge execution'],
    },
    {
      stageNumber: 4,
      title: `Critical Analysis, Quality & Standard Practice in ${name}`,
      description: `Evaluation of techniques, performance diagnostics, quality standards, critique, and optimization in ${name}.`,
      bloomLevel: 'ANALYZE' as const,
      sampleTopics: [
        `Critical Analysis and Performance Evaluation in ${name}`,
        `Quality Standards, Best Practices and Professional Criteria`,
        `Troubleshooting, Common Error Diagnosis and Remediation`,
        `Comparative Method Evaluation and Technique Refinement`,
      ],
      practicalExerciseFocus: ['Diagnostic evaluation and technique critique', 'Remediation and refinement laboratory'],
    },
    {
      stageNumber: 5,
      title: `Advanced Synthesis, Capstone Project & Portfolio in ${name}`,
      description: `Integration of all learned competencies into comprehensive projects, creative demonstrations, or real-world capstone work.`,
      bloomLevel: 'CREATE' as const,
      sampleTopics: [
        `Comprehensive Project Planning and Ideation in ${name}`,
        `Advanced Synthesis and Multi-Competency Integration`,
        `Real-World Case Study or Creative Demonstration Execution`,
        `Final Presentation, Portfolio Review and Future Pathways`,
      ],
      practicalExerciseFocus: ['Capstone project execution', 'Final demonstration and peer portfolio review'],
    },
  ];
}
