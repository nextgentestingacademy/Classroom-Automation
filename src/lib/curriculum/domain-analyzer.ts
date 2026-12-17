import type { CurriculumTrackType } from './types';
import {
  deriveSubjectUnderstanding,
  type SubjectUnderstanding,
  type UniversalSubjectType,
} from './subject-understanding';
import {
  buildJavaTheoryModules,
  buildJavaPracticalLabs,
  buildPythonTheoryModules,
  buildPythonPracticalLabs,
  buildCTheoryModules,
  buildCPracticalLabs,
  buildGenericProgrammingTheoryModules,
  buildGenericProgrammingPracticalLabs,
} from './programming-blueprints';

export type SubjectDomainCategory =
  | 'PROGRAMMING_FUNDAMENTALS'
  | 'DATA_STRUCTURES_ALGORITHMS'
  | 'SOFTWARE_ENGINEERING_TESTING'
  | 'SYSTEMS_NETWORKING'
  | 'DATABASE_SYSTEMS'
  | 'WEB_CLOUD_DEVOPS'
  | 'CYBERSECURITY_INFOSEC'
  | 'OPERATING_SYSTEMS'
  | 'ARTIFICIAL_INTELLIGENCE_DATA'
  | 'LANGUAGE_LEARNING'
  | 'ARTS_MEDIA'
  | 'MUSIC_PERFORMING'
  | 'GENERAL_EDUCATION'
  | 'GENERAL_COMPUTING';

export type LearnerLevel = 'INTRODUCTORY' | 'INTERMEDIATE' | 'ADVANCED';

export type PracticalDifficulty = 'BEGINNER' | 'EASY' | 'INTERMEDIATE' | 'ADVANCED';

export interface PedagogicalProgressionStage {
  stageNumber: number;
  stageName: string;
  theme: string;
  bloomLevel: 'REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE';
  typicalSessionTitles: string[];
  keyCompetencies: string[];
  practicalExerciseFocus?: string[];
}

export interface PracticalLabBlueprint {
  labNumber: number;
  labTitle: string;
  difficulty: PracticalDifficulty;
  practicalObjective: string;
  implementationFocus: string;
  exerciseFocus: string[];
  practicalActivities: string[];
  expectedOutcome: string;
}

export interface SubjectDomainBlueprint {
  courseTitle: string;
  courseCode?: string | null;
  domainCategory: SubjectDomainCategory;
  subjectType?: UniversalSubjectType;
  understanding?: SubjectUnderstanding;
  learnerLevel: LearnerLevel;
  learnerDescription: string;
  isProgramming: boolean;
  technologyContext: {
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    toolPlatform?: string | null;
    toolVersion?: string | null;
    frameworkLibrary?: string | null;
    runtimeCompiler?: string | null;
    devEnvironment?: string | null;
    ecosystem: string;
  };
  pedagogicalProgression: PedagogicalProgressionStage[];
  courseLearningOutcomes: {
    outcomeCode: string;
    description: string;
    bloomLevel: 'REMEMBER' | 'UNDERSTAND' | 'APPLY' | 'ANALYZE' | 'EVALUATE' | 'CREATE';
  }[];
  theoryModuleBlueprints: {
    moduleNumber: number;
    title: string;
    description: string;
    sessionBlueprints: {
      sessionNumber: number;
      title: string;
      objectives: string[];
      topics: {
        title: string;
        description: string;
        subtopics: string[];
      }[];
      cloCode: string;
    }[];
  }[];
  practicalLabBlueprints: PracticalLabBlueprint[];
}

export interface AnalyzeSubjectParams {
  subjectName: string;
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
 * Analyzes subject parameters dynamically to construct a structured SubjectDomainBlueprint.
 * Supports arbitrary subjects without hardcoded individual course branches.
 */
export function analyzeSubjectDomain(params: AnalyzeSubjectParams): SubjectDomainBlueprint {
  const understanding = deriveSubjectUnderstanding(params);
  const name = params.subjectName.trim();
  const lowerName = name.toLowerCase();
  const code = params.subjectCode || '';
  const tech = params.technologyContext || {};

  // 1. Detect Programming Language & Ecosystem
  let programmingLanguage = tech.programmingLanguage || null;
  let languageVersion = tech.languageVersion || null;
  let toolPlatform = tech.toolPlatform || null;
  let toolVersion = tech.toolVersion || null;

  // Infer language from title if not explicitly set
  if (!programmingLanguage) {
    if (/\busing c\b|\bin c\b|c programming\b|\bansi c\b/i.test(lowerName)) {
      programmingLanguage = 'C';
      languageVersion = languageVersion || 'C17 / C23';
    } else if (/\bjava\b/i.test(lowerName)) {
      programmingLanguage = 'Java';
      languageVersion = languageVersion || '25.0.1';
    } else if (/\bpython\b/i.test(lowerName)) {
      programmingLanguage = 'Python';
      languageVersion = languageVersion || '3.12';
    } else if (/\bc\+\+\b|\bcpp\b/i.test(lowerName)) {
      programmingLanguage = 'C++';
      languageVersion = languageVersion || 'C++20';
    } else if (/\bjavascript\b|\bnode\b|\bjs\b/i.test(lowerName)) {
      programmingLanguage = 'JavaScript';
      languageVersion = languageVersion || 'ES2024';
    }
  }

  // Infer tools from title if not explicitly set
  if (!toolPlatform) {
    if (/\bpostman\b/i.test(lowerName)) toolPlatform = 'Postman';
    else if (/\bjmeter\b/i.test(lowerName)) toolPlatform = 'Apache JMeter';
    else if (/\bwireshark\b/i.test(lowerName)) toolPlatform = 'Wireshark';
    else if (/\bgit\b/i.test(lowerName)) toolPlatform = 'Git & GitHub';
    else if (/\bdocker\b/i.test(lowerName)) toolPlatform = 'Docker';
    else if (/\blinux\b|\bbash\b/i.test(lowerName)) toolPlatform = 'Linux / Bash';
  }

  // 2. Classify Domain Category dynamically
  let domainCategory: SubjectDomainCategory = 'GENERAL_EDUCATION';
  let isProgramming = false;

  if (understanding.subjectType === 'LANGUAGE_LEARNING') {
    domainCategory = 'LANGUAGE_LEARNING';
    isProgramming = false;
  } else if (understanding.subjectType === 'ARTS' || /photography/i.test(lowerName)) {
    domainCategory = 'ARTS_MEDIA';
    isProgramming = false;
  } else if (understanding.subjectType === 'MUSIC') {
    domainCategory = 'MUSIC_PERFORMING';
    isProgramming = false;
  } else if (understanding.subjectType === 'COMMUNICATION' || /business communication/i.test(lowerName)) {
    domainCategory = 'GENERAL_EDUCATION';
    isProgramming = false;
  } else if (
    lowerName.includes('data structure') ||
    lowerName.includes('algorithm') ||
    lowerName.includes('dsa')
  ) {
    domainCategory = 'DATA_STRUCTURES_ALGORITHMS';
    isProgramming = true;
  } else if (
    lowerName.includes('network') ||
    (lowerName.includes('communication') && (lowerName.includes('data') || lowerName.includes('computer') || lowerName.includes('telecom'))) ||
    lowerName.includes('tcp') ||
    lowerName.includes('telecom')
  ) {
    domainCategory = 'SYSTEMS_NETWORKING';
    isProgramming = Boolean(tech.assessmentType === 'PROGRAMMING');
  } else if (
    lowerName.includes('testing') ||
    lowerName.includes('qa') ||
    lowerName.includes('quality assurance') ||
    lowerName.includes('software testing')
  ) {
    domainCategory = 'SOFTWARE_ENGINEERING_TESTING';
    isProgramming = Boolean(programmingLanguage || tech.assessmentType === 'PROGRAMMING');
  } else if (
    lowerName.includes('database') ||
    lowerName.includes('dbms') ||
    lowerName.includes('sql') ||
    lowerName.includes('rdbms')
  ) {
    domainCategory = 'DATABASE_SYSTEMS';
    isProgramming = Boolean(programmingLanguage || tech.assessmentType === 'PROGRAMMING');
  } else if (
    lowerName.includes('security') ||
    lowerName.includes('cyber') ||
    lowerName.includes('cryptograph') ||
    lowerName.includes('infosec')
  ) {
    domainCategory = 'CYBERSECURITY_INFOSEC';
    isProgramming = Boolean(programmingLanguage || tech.assessmentType === 'PROGRAMMING');
  } else if (
    lowerName.includes('operating system') ||
    lowerName.includes('os ') ||
    lowerName.endsWith(' os') ||
    lowerName.includes('unix') ||
    lowerName.includes('linux kernel')
  ) {
    domainCategory = 'OPERATING_SYSTEMS';
    isProgramming = Boolean(programmingLanguage || tech.assessmentType === 'PROGRAMMING');
  } else if (
    lowerName.includes('web') ||
    lowerName.includes('cloud') ||
    lowerName.includes('devops') ||
    lowerName.includes('microservice')
  ) {
    domainCategory = 'WEB_CLOUD_DEVOPS';
    isProgramming = true;
  } else if (
    lowerName.includes('ai') ||
    lowerName.includes('artificial intelligence') ||
    lowerName.includes('machine learning') ||
    lowerName.includes('data science')
  ) {
    domainCategory = 'ARTIFICIAL_INTELLIGENCE_DATA';
    isProgramming = true;
  } else if (
    programmingLanguage ||
    lowerName.includes('programming') ||
    lowerName.includes('art of programming') ||
    lowerName.includes('coding') ||
    lowerName.includes('software development') ||
    tech.assessmentType === 'PROGRAMMING'
  ) {
    domainCategory = 'PROGRAMMING_FUNDAMENTALS';
    isProgramming = true;
  } else {
    domainCategory = 'GENERAL_EDUCATION';
    isProgramming = false;
  }

  // 3. Infer Learner Level
  let learnerLevel: LearnerLevel = 'INTERMEDIATE';
  let learnerDescription = 'Undergraduate degree students with standard prerequisites.';

  const isIntroductory =
    lowerName.includes('art of programming') ||
    lowerName.includes('introduction') ||
    lowerName.includes('introductory') ||
    lowerName.includes('fundamental') ||
    lowerName.includes('basics') ||
    lowerName.includes('for beginners') ||
    String(params.academicYear).includes('1') ||
    String(params.semester) === '1' ||
    String(params.semester) === '2' ||
    /fy\b|first year/i.test(`${params.degree || ''} ${params.department || ''} ${name}`);

  const isAdvanced =
    lowerName.includes('advanced') ||
    lowerName.includes('distributed') ||
    lowerName.includes('applied') ||
    lowerName.includes('enterprise') ||
    String(params.academicYear).includes('3') ||
    String(params.academicYear).includes('4') ||
    String(params.semester) === '5' ||
    String(params.semester) === '6' ||
    /ty\b|third year|final year|master|msc|m\.tech/i.test(`${params.degree || ''} ${params.department || ''} ${name}`);

  if (isIntroductory) {
    learnerLevel = 'INTRODUCTORY';
    learnerDescription = 'First-Year Undergraduate (e.g. FY BSc IT / FY B.Tech / BCA) with little or no prior formal computing background.';
  } else if (isAdvanced) {
    learnerLevel = 'ADVANCED';
    learnerDescription = 'Advanced Undergraduate / Post-Graduate learners with foundational and intermediate systems mastery.';
  }

  const langTag = programmingLanguage || '';
  const ecosystem = langTag || toolPlatform || 'Standard Computing Environment';

  // 4. Generate Pedagogical Progression & Blueprints Based on Domain
  const progression = buildProgressionStages(domainCategory, learnerLevel, name, langTag, toolPlatform, understanding);
  const clos = buildCourseLearningOutcomes(name, domainCategory, learnerLevel, langTag, understanding);
  const theoryModules = buildTheoryModuleBlueprints(name, domainCategory, learnerLevel, langTag, toolPlatform, understanding);
  const practicalLabs = buildPracticalLabBlueprints(name, domainCategory, learnerLevel, isProgramming, langTag, toolPlatform, understanding);

  return {
    courseTitle: name,
    courseCode: code,
    domainCategory,
    subjectType: understanding.subjectType,
    understanding,
    learnerLevel,
    learnerDescription,
    isProgramming,
    technologyContext: {
      programmingLanguage,
      languageVersion,
      toolPlatform,
      toolVersion,
      frameworkLibrary: tech.frameworkLibrary || null,
      runtimeCompiler: tech.runtimeCompiler || null,
      devEnvironment: tech.devEnvironment || null,
      ecosystem,
    },
    pedagogicalProgression: progression,
    courseLearningOutcomes: clos,
    theoryModuleBlueprints: theoryModules,
    practicalLabBlueprints: practicalLabs,
  };
}

// ---------------------------------------------------------------------------
// Progression Stage Builder
// ---------------------------------------------------------------------------

function buildProgressionStages(
  domain: SubjectDomainCategory,
  level: LearnerLevel,
  courseTitle: string,
  lang: string,
  tool: string | null,
  understanding?: SubjectUnderstanding
): PedagogicalProgressionStage[] {
  if (understanding && understanding.pedagogicalStages && understanding.pedagogicalStages.length > 0) {
    return understanding.pedagogicalStages.map((stage) => ({
      stageNumber: stage.stageNumber,
      stageName: stage.title,
      theme: stage.description,
      bloomLevel: stage.bloomLevel,
      typicalSessionTitles: stage.sampleTopics,
      keyCompetencies: understanding.coreCompetencies,
      practicalExerciseFocus: stage.practicalExerciseFocus,
    }));
  }
  const target = lang || tool || courseTitle;

  switch (domain) {
    case 'PROGRAMMING_FUNDAMENTALS': {
      const isJava = Boolean(/java\b/i.test(lang) || /java\b/i.test(courseTitle));
      const isPython = Boolean(/python\b/i.test(lang) || /python\b/i.test(courseTitle));

      if (isJava) {
        return [
          {
            stageNumber: 1,
            stageName: 'Problem Solving & Java Platform Architecture',
            theme: 'Problem-solving logic, algorithms, flowcharts, JVM/JRE/JDK lifecycle, and Java program structure',
            bloomLevel: 'UNDERSTAND',
            typicalSessionTitles: [
              'Introduction to Programming and Java Platform Architecture',
              'Java Development Environment, Tools & Class Structure',
            ],
            keyCompetencies: ['Algorithm formulation', 'JVM bytecode understanding', 'JDK tools usage', 'Java class structure'],
            practicalExerciseFocus: ['JDK setup and IDE configuration', 'Bytecode execution via java and javac', 'Basic console output'],
          },
          {
            stageNumber: 2,
            stageName: 'Variables, Primitive Types, I/O & Operators in Java',
            theme: 'Primitive data types, type casting, Scanner user input, operators and expressions in Java',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Variables, Primitive Types and Type Casting in Java',
              'Java Operators, Expressions and Formatted Console I/O',
            ],
            keyCompetencies: ['Primitive variable declaration', 'Type casting (widening/narrowing)', 'Scanner console input', 'Operator precedence'],
            practicalExerciseFocus: ['Scanner user input programs', 'Type conversion and casting', 'Formatted printf displays'],
          },
          {
            stageNumber: 3,
            stageName: 'Control Flow: Decisions & Repetition in Java',
            theme: 'Conditional branching, switch expressions, iterative loops and algorithmic pattern logic in Java',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Decision Making and Conditional Branching in Java',
              'Iterative Loops and Loop Control in Java',
              'Problem Solving and Algorithmic Pattern Logic in Java',
            ],
            keyCompetencies: ['if-else conditional branching', 'Switch expressions', 'Bounded & unbounded iteration', 'Loop nesting'],
            practicalExerciseFocus: ['Conditional branching programs', 'Mathematical series generation', 'Pattern printing in Java'],
          },
          {
            stageNumber: 4,
            stageName: 'Modular Methods & Parameter Passing in Java',
            theme: 'Method declarations, pass-by-value semantics, method overloading, and return values',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Modular Methods, Parameter Passing and Method Overloading',
            ],
            keyCompetencies: ['Method signatures', 'Pass-by-value semantics in Java', 'Method overloading', 'Scope and lifetime'],
            practicalExerciseFocus: ['Modular math utilities', 'Method overloading exercises', 'Recursive algorithms'],
          },
          {
            stageNumber: 5,
            stageName: 'Aggregate Data Structures: Arrays & Strings in Java',
            theme: '1D/2D arrays, boundary safety, enhanced for-each loops, String pool, and StringBuilder',
            bloomLevel: 'ANALYZE',
            typicalSessionTitles: [
              'Single-Dimensional and Multi-Dimensional Arrays in Java',
              'String Handling and the Java String Pool',
            ],
            keyCompetencies: ['1D/2D array manipulation', 'Array bounds checking', 'String pool immutability', 'StringBuilder usage'],
            practicalExerciseFocus: ['Array statistics and linear search', '2D matrix arithmetic', 'String palindrome and text manipulation'],
          },
          {
            stageNumber: 6,
            stageName: 'Object-Oriented Programming: Classes & Objects in Java',
            theme: 'Class definitions, object instantiation, encapsulation, constructors, and JVM memory lifecycle',
            bloomLevel: 'ANALYZE',
            typicalSessionTitles: [
              'Classes, Objects and Encapsulation Fundamentals',
              "Constructors, Keyword 'this' and Memory Lifecycle in Java",
            ],
            keyCompetencies: ['Class and object instantiation', 'Encapsulation with private/public', 'Constructor chaining', 'JVM memory lifecycle'],
            practicalExerciseFocus: ['Encapsulated model classes', 'Object instantiation with new', 'Constructor initialization and validation'],
          },
          {
            stageNumber: 7,
            stageName: 'Inheritance, Interfaces, Exceptions & File I/O in Java',
            theme: 'Class inheritance, polymorphism, interfaces, exception handling, and persistent text file I/O in Java',
            bloomLevel: 'CREATE',
            typicalSessionTitles: [
              'Inheritance, Polymorphism and Method Overriding in Java',
              'Abstract Classes and Interfaces in Java',
              'Exception Handling, Java File I/O & Application Synthesis',
            ],
            keyCompetencies: ['Class inheritance with extends', 'Interface design with implements', 'try-catch exception handling', 'File I/O persistence'],
            practicalExerciseFocus: ['Inheritance hierarchy design', 'Interface implementation', 'Integrated Java mini-project with file I/O'],
          },
        ];
      }

      if (isPython) {
        return [
          {
            stageNumber: 1,
            stageName: 'Problem Solving & Python Platform Architecture',
            theme: 'Computational thinking, interpreted execution, Python REPL, and basic syntax',
            bloomLevel: 'UNDERSTAND',
            typicalSessionTitles: [
              'Introduction to Python Platform and Execution Model',
              'Variables, Dynamic Typing and Core Data Types in Python',
            ],
            keyCompetencies: ['Interpreted execution', 'Dynamic variable binding', 'REPL experimentation', 'Core data types'],
            practicalExerciseFocus: ['Python installation and REPL', 'Script execution', 'Basic numeric operations'],
          },
          {
            stageNumber: 2,
            stageName: 'Interactive I/O, Operators & Strings in Python',
            theme: 'User input with input(), f-strings, arithmetic and comparison operators, and sequence slicing',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Interactive Console I/O and String Formatting in Python',
              'Python Strings, Indexing, Slicing and String Methods',
            ],
            keyCompetencies: ['Interactive input() handling', 'f-string interpolation', 'String indexing & slicing', 'Built-in string methods'],
            practicalExerciseFocus: ['Interactive user scripts', 'f-string formatting', 'String slicing exercises'],
          },
          {
            stageNumber: 3,
            stageName: 'Control Flow & Sequence Iteration in Python',
            theme: 'Indentation, if-elif-else branching, while loops, and for loops with range()',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Conditional Branching and Decision Logic in Python',
              'Iterative Loops and Sequence Traversal in Python',
            ],
            keyCompetencies: ['Indentation syntax', 'if-elif-else logic', 'for loops with range()', 'Loop control (break/continue)'],
            practicalExerciseFocus: ['Branching decision scripts', 'Series calculation loops', 'Pattern printing in Python'],
          },
          {
            stageNumber: 4,
            stageName: 'Python Collections & Comprehensions',
            theme: 'Lists, mutability, list comprehensions, tuples, sets, and dictionaries',
            bloomLevel: 'ANALYZE',
            typicalSessionTitles: [
              'Lists, Mutability and List Comprehensions in Python',
              'Tuples, Sets and Dictionaries in Python',
            ],
            keyCompetencies: ['List manipulation and slicing', 'List comprehension syntax', 'Dictionary key-value mapping', 'Set uniqueness'],
            practicalExerciseFocus: ['List statistics and filtering', 'Dictionary lookup tables', 'Set operations'],
          },
          {
            stageNumber: 5,
            stageName: 'Modular Functions, Scope & Modules in Python',
            theme: 'Function definitions (def), *args, **kwargs, LEGB scope, and standard library modules',
            bloomLevel: 'APPLY',
            typicalSessionTitles: [
              'Defining Functions, Parameters and Return Semantics',
              'Variable Arguments (*args, **kwargs) and Scope (LEGB)',
              'Lambda Functions, Functional Tools and Standard Modules',
            ],
            keyCompetencies: ['Function definition with def', 'Arbitrary arguments (*args, **kwargs)', 'LEGB scope resolution', 'Module imports'],
            practicalExerciseFocus: ['Modular utility functions', 'Variable argument handlers', 'Standard library usage (math, random)'],
          },
          {
            stageNumber: 6,
            stageName: 'Object-Oriented Python & Inheritance',
            theme: 'Classes, instances, __init__ constructor, self reference, and single inheritance',
            bloomLevel: 'ANALYZE',
            typicalSessionTitles: [
              'Classes, Objects, __init__ and Methods in Python',
              'Inheritance, Method Overriding and Special Magic Methods',
            ],
            keyCompetencies: ['class definitions', '__init__ constructor usage', 'Inheritance with super()', 'Dunder magic methods'],
            practicalExerciseFocus: ['Custom model classes', 'Inheritance hierarchies', 'Magic method implementations (__str__)'],
          },
          {
            stageNumber: 7,
            stageName: 'File I/O, Exceptions & Python Project Synthesis',
            theme: 'with open() file operations, try-except error handling, and complete Python project synthesis',
            bloomLevel: 'CREATE',
            typicalSessionTitles: [
              'File I/O Operations and Context Managers in Python',
              'Exception Handling, Robust Error Recovery & Project Synthesis',
            ],
            keyCompetencies: ['with open() context managers', 'try-except-finally handling', 'Persistent file records', 'End-to-end Python project'],
            practicalExerciseFocus: ['File reading and writing', 'Exception handling recovery', 'Integrated CLI mini-project in Python'],
          },
        ];
      }

      return [
        {
          stageNumber: 1,
          stageName: 'Problem Solving & Language Environment',
          theme: 'Problem-solving logic, algorithms, flowcharts, compilation lifecycle and basic program structure',
          bloomLevel: 'UNDERSTAND',
          typicalSessionTitles: [
            `Introduction to Programming and ${lang || 'Problem Solving'}`,
            `${lang || 'Programming'} Environment, Lifecycle and Structure`,
          ],
          keyCompetencies: ['Algorithm formulation', 'Flowchart design', 'Source compilation', 'Program execution'],
          practicalExerciseFocus: ['Environment setup', 'Basic input/output', 'Arithmetic calculations'],
        },
        {
          stageNumber: 2,
          stageName: 'Variables, Types, I/O & Operators',
          theme: 'Data types, memory representations, formatted I/O, operators and expressions',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Variables, Constants and Fundamental Data Types',
            'Formatted Input, Output and Operators',
          ],
          keyCompetencies: ['Variable declaration', 'Type modifiers', 'Formatted I/O', 'Arithmetic & logical operators'],
          practicalExerciseFocus: ['Variable declaration', 'Formatted output', 'Expression evaluation'],
        },
        {
          stageNumber: 3,
          stageName: 'Control Flow: Decisions & Repetition',
          theme: 'Branching logic, multi-way selection, conditional operators, iterative loops and nested control',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Decision Making and Conditional Branching',
            'Loops and Iteration Structures',
            'Problem Solving and Iterative Patterns',
          ],
          keyCompetencies: ['Conditional branching', 'Multi-way selection', 'Bounded & unbounded iteration', 'Loop nesting'],
          practicalExerciseFocus: ['Conditional logic programs', 'Iteration and series generation', 'Pattern printing'],
        },
        {
          stageNumber: 4,
          stageName: 'Modularization & Functions',
          theme: 'Functional decomposition, parameter passing, return semantics, variable scope and lifetime',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Functions and Modular Program Decomposition',
            'Parameter Passing, Scope and Storage Classes',
          ],
          keyCompetencies: ['Function declaration & definition', 'Parameter passing by value/reference', 'Local vs global scope'],
          practicalExerciseFocus: ['Modular math utilities', 'Multi-function calculator', 'Recursive functions'],
        },
        {
          stageNumber: 5,
          stageName: 'Aggregate Data Structures: Arrays & Strings',
          theme: 'Contiguous data structures, linear search, sorting, multi-dimensional matrices and string manipulation',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Single-Dimensional and Multi-Dimensional Arrays',
            'Strings and Textual Data Processing',
            'Array Operations: Searching and Sorting',
          ],
          keyCompetencies: ['Array indexing and bounds', 'Matrix mathematics', 'String processing functions', 'Linear search & bubble sort'],
          practicalExerciseFocus: ['Array statistics and searching', 'Matrix operations', 'String reversal and palindrome verification'],
        },
        {
          stageNumber: 6,
          stageName: 'Memory Management & Composite Data Types',
          theme: 'Pointers, memory addresses, dynamic allocation, structures, unions and enumerations',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Pointers and Memory Addressing',
            'Structures, Unions and User-Defined Types',
            'Dynamic Memory Allocation and Management',
          ],
          keyCompetencies: ['Address-of and dereference operators', 'Pointer arithmetic', 'Structure composition', 'Dynamic heap allocation'],
          practicalExerciseFocus: ['Pointer swapping and traversal', 'Student/employee record structures', 'Dynamic array sizing'],
        },
        {
          stageNumber: 7,
          stageName: 'Persistent Storage & Real-World Integration',
          theme: 'File streams, sequential and random I/O, error handling, defensive programming and mini-project synthesis',
          bloomLevel: 'CREATE',
          typicalSessionTitles: [
            'File Handling and Stream I/O Operations',
            'Error Handling, Debugging and Code Hygiene',
            'Integrated Project Architecture and Application Synthesis',
          ],
          keyCompetencies: ['File reading and writing', 'Error diagnosis and debugging', 'Full application design'],
          practicalExerciseFocus: ['File record persistence', 'Error checking and verification', 'Complete menu-driven mini-project'],
        },
      ];
    }

    case 'SYSTEMS_NETWORKING':
      return [
        {
          stageNumber: 1,
          stageName: 'Networking Fundamentals & Architectures',
          theme: 'Network topologies, client-server models, peer-to-peer, layered architectures, OSI 7-Layer model and TCP/IP stack',
          bloomLevel: 'UNDERSTAND',
          typicalSessionTitles: [
            'Introduction to Computer Networks and Topologies',
            'Network Architectures: OSI Reference Model and TCP/IP Suite',
          ],
          keyCompetencies: ['Topology evaluation', 'Layered communication', 'PDU encapsulation & decapsulation'],
          practicalExerciseFocus: ['Network interface inspection', 'Packet tracing and basic ping/traceroute'],
        },
        {
          stageNumber: 2,
          stageName: 'Physical & Data Link Layers',
          theme: 'Transmission media, framing, error detection (CRC), flow control, MAC addressing and Ethernet switching',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Physical Layer Transmission Media and Encoding',
            'Data Link Layer: Framing, Error Control and Flow Control',
            'Ethernet, Medium Access Control (MAC) and Switching',
          ],
          keyCompetencies: ['Error detection techniques', 'Collision avoidance', 'Switching and bridge tables'],
          practicalExerciseFocus: ['Wireshark Ethernet frame analysis', 'ARP cache inspection and broadcast analysis'],
        },
        {
          stageNumber: 3,
          stageName: 'Network Layer & IP Addressing',
          theme: 'IPv4 addressing, subnetting, CIDR notation, IPv6 fundamentals and ICMP control messaging',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Network Layer Principles and IPv4 Addressing',
            'Subnetting, Variable-Length Subnet Masks (VLSM) and CIDR',
            'IPv6 Architecture and ICMP Protocol Operations',
          ],
          keyCompetencies: ['Subnet calculation', 'CIDR mask partitioning', 'IP header analysis'],
          practicalExerciseFocus: ['Subnet design calculations', 'IP routing table configuration', 'ICMP packet inspection'],
        },
        {
          stageNumber: 4,
          stageName: 'Routing Protocols & Forwarding',
          theme: 'Packet forwarding algorithms, Distance Vector (RIP), Link State (OSPF), Autonomous Systems and BGP',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Packet Forwarding and Static vs Dynamic Routing',
            'Intra-Domain Routing: RIP and OSPF Protocols',
            'Inter-Domain Routing: Autonomous Systems and BGP',
          ],
          keyCompetencies: ['Shortest path algorithm calculation', 'Link-state convergence', 'Border gateway policies'],
          practicalExerciseFocus: ['Router simulator topology creation', 'Static route configuration', 'OSPF neighbor analysis'],
        },
        {
          stageNumber: 5,
          stageName: 'Transport Layer Protocols & Reliability',
          theme: 'Process-to-process communication, port numbers, TCP 3-way handshake, flow control, sliding window and UDP',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Transport Layer Services, Ports and Multiplexing',
            'Transmission Control Protocol (TCP): Handshake and Reliability',
            'TCP Congestion Control and User Datagram Protocol (UDP)',
          ],
          keyCompetencies: ['TCP state transitions', 'Sliding window flow control', 'Reliable data transfer vs low-latency UDP'],
          practicalExerciseFocus: ['Wireshark TCP 3-way handshake capture', 'Port scanning inspection', 'UDP socket communication test'],
        },
        {
          stageNumber: 6,
          stageName: 'Application Layer & Network Services',
          theme: 'Domain Name System (DNS), HTTP/HTTPS, FTP, SMTP, IMAP and DHCP host configuration',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Domain Name System (DNS) and Resolution Hierarchy',
            'Hypertext Transfer Protocol (HTTP/HTTPS) and Web Traffic',
            'Email (SMTP/IMAP) and Dynamic Host Configuration (DHCP)',
          ],
          keyCompetencies: ['DNS query resolution', 'HTTP request/response inspection', 'DHCP DORA workflow'],
          practicalExerciseFocus: ['nslookup and dig queries', 'HTTP header packet capture', 'DHCP lease capture'],
        },
        {
          stageNumber: 7,
          stageName: 'Network Security, Operations & Troubleshooting',
          theme: 'Firewalls, Network Address Translation (NAT), cryptographic tunnels (VPN, TLS), diagnostics and troubleshooting',
          bloomLevel: 'EVALUATE',
          typicalSessionTitles: [
            'Network Security: Firewalls, ACLs and Network Address Translation (NAT)',
            'Secure Communications: TLS, SSH and Virtual Private Networks (VPN)',
            'Network Diagnostics, Troubleshooting and Performance Monitoring',
          ],
          keyCompetencies: ['ACL packet filtering', 'NAT translation inspection', 'Systematic network fault isolation'],
          practicalExerciseFocus: ['Firewall rule configuration', 'Wireshark TLS handshake inspection', 'Network troubleshooting lab'],
        },
      ];

    case 'DATA_STRUCTURES_ALGORITHMS':
      return [
        {
          stageNumber: 1,
          stageName: 'Algorithmic Foundations & Complexity Analysis',
          theme: 'Algorithm analysis, Big-O, Omega, Theta notation, time and space complexity, recurrence relations',
          bloomLevel: 'UNDERSTAND',
          typicalSessionTitles: [
            'Introduction to Data Structures and Algorithmic Efficiency',
            'Asymptotic Analysis: Big-O, Time and Space Complexity',
          ],
          keyCompetencies: ['Asymptotic growth calculation', 'Worst, average and best-case analysis'],
          practicalExerciseFocus: ['Benchmarking execution time', 'Empirical complexity testing in Java'],
        },
        {
          stageNumber: 2,
          stageName: 'Linear Data Structures: Arrays & Linked Lists',
          theme: 'Dynamic arrays, singly, doubly and circular linked lists, node insertion, deletion and traversal',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Linear Arrays and Dynamic Array Implementations',
            'Singly Linked Lists: Node Operations and Traversal',
            'Doubly Linked Lists and Circular Linked Lists',
          ],
          keyCompetencies: ['Pointer manipulation', 'Memory locality vs linked nodes', 'List reversal and cycle detection'],
          practicalExerciseFocus: ['Custom SinglyLinkedList in Java', 'DoublyLinkedList implementation', 'Cycle detection algorithm'],
        },
        {
          stageNumber: 3,
          stageName: 'Stacks, Queues & Practical Applications',
          theme: 'LIFO stack semantics, FIFO queues, circular queues, deques, expression evaluation (infix to postfix)',
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            'Stacks: Array and Linked Implementations and Invariants',
            'Stack Applications: Balanced Parentheses and Infix to Postfix',
            'Queues: Linear, Circular Queues and Double-Ended Queues (Deque)',
          ],
          keyCompetencies: ['LIFO/FIFO operations', 'Expression parsing and evaluation', 'Buffer management'],
          practicalExerciseFocus: ['Stack implementation and expression evaluator', 'Circular queue buffer implementation'],
        },
        {
          stageNumber: 4,
          stageName: 'Searching, Sorting & Divide-and-Conquer',
          theme: 'Linear search, binary search, bubble sort, insertion sort, merge sort, quick sort and stability analysis',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Searching Algorithms: Linear Search and Binary Search',
            'Elementary Sorting: Bubble, Selection and Insertion Sort',
            'Advanced Divide-and-Conquer Sorting: Merge Sort and Quick Sort',
          ],
          keyCompetencies: ['Recursive partitioning', 'Comparative sorting bounds', 'In-place vs auxiliary space sorting'],
          practicalExerciseFocus: ['Binary search on sorted arrays', 'Merge sort and Quick sort implementations with Java 25.0.1'],
        },
        {
          stageNumber: 5,
          stageName: 'Hierarchical Structures: Trees & Binary Search Trees',
          theme: 'Tree terminology, binary trees, traversals (preorder, inorder, postorder, level-order), BST operations',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Binary Trees: Properties, Representation and Traversals',
            'Binary Search Trees (BST): Insertion, Search and Deletion',
            'Balanced Trees: AVL Tree Rotations and Balance Factors',
          ],
          keyCompetencies: ['Tree traversal algorithms', 'BST search invariants', 'Tree balancing rotations'],
          practicalExerciseFocus: ['BinarySearchTree class implementation', 'Inorder, preorder, postorder traversals', 'Node deletion in BST'],
        },
        {
          stageNumber: 6,
          stageName: 'Graph Structures & Priority Queues',
          theme: 'Graph representations (adjacency matrix and list), BFS, DFS, Heaps (min-heap, max-heap), Priority Queues',
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            'Graph Representation: Adjacency Matrices and Adjacency Lists',
            'Graph Traversal Algorithms: Breadth-First and Depth-First Search',
            'Heaps, Priority Queues and Heap Sort Implementation',
          ],
          keyCompetencies: ['Graph traversal', 'Heap invariant maintenance (sift-up, sift-down)', 'Priority queue scheduling'],
          practicalExerciseFocus: ['Graph adjacency list and BFS/DFS traversal', 'Binary Heap and HeapSort in Java'],
        },
        {
          stageNumber: 7,
          stageName: 'Hashing, Advanced Algorithms & Problem Synthesis',
          theme: 'Hash functions, collision resolution (chaining, open addressing), shortest path (Dijkstra) and synthesis',
          bloomLevel: 'CREATE',
          typicalSessionTitles: [
            'Hashing: Hash Tables, Hash Functions and Collision Resolution',
            'Shortest Path and Minimum Spanning Trees: Dijkstra and Prim',
            'Integrated Algorithmic Problem Solving and Application Project',
          ],
          keyCompetencies: ['Hash table design', 'Greedy graph algorithms', 'Complex problem decomposition'],
          practicalExerciseFocus: ['HashTable with separate chaining', 'Dijkstra shortest path algorithm', 'Integrated DSA mini-project'],
        },
      ];

    default:
      // Generic arbitrary subject progression
      return [
        {
          stageNumber: 1,
          stageName: `Foundations of ${courseTitle}`,
          theme: `Core terminology, historical development, foundational principles and domain scope of ${courseTitle}`,
          bloomLevel: 'UNDERSTAND',
          typicalSessionTitles: [
            `Introduction to ${courseTitle}: Scope, Definitions and Principles`,
            `Foundational Concepts and Operational Paradigms of ${courseTitle}`,
          ],
          keyCompetencies: ['Foundational terminology', 'Domain boundary definition', 'Core principles identification'],
          practicalExerciseFocus: ['Domain tool configuration', 'Foundational baseline exercise'],
        },
        {
          stageNumber: 2,
          stageName: `Core Mechanics & Methods in ${courseTitle}`,
          theme: `Essential models, working mechanisms, structural components and standard techniques in ${courseTitle}`,
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            `Core Mechanics and Essential Components of ${courseTitle}`,
            `Standard Methodologies and Practical Techniques in ${courseTitle}`,
          ],
          keyCompetencies: ['Technique application', 'Model execution', 'Process adherence'],
          practicalExerciseFocus: ['Hands-on method execution', 'Parameter setup and verification'],
        },
        {
          stageNumber: 3,
          stageName: `Applied Workflows & Implementation in ${courseTitle}`,
          theme: `Practical implementation, workflows, tools and problem-solving scenarios in ${courseTitle}`,
          bloomLevel: 'APPLY',
          typicalSessionTitles: [
            `Applied Workflows and Process Automation in ${courseTitle}`,
            `Domain Problem Solving and Practical Realization in ${courseTitle}`,
          ],
          keyCompetencies: ['Workflow construction', 'Problem decomposition', 'Tool-assisted execution'],
          practicalExerciseFocus: ['End-to-end task execution', 'Output validation and logging'],
        },
        {
          stageNumber: 4,
          stageName: `Analysis, Optimization & Best Practices in ${courseTitle}`,
          theme: `Evaluation, performance tuning, troubleshooting, quality assurance and industry standards in ${courseTitle}`,
          bloomLevel: 'ANALYZE',
          typicalSessionTitles: [
            `Analysis, Diagnostics and Performance Evaluation in ${courseTitle}`,
            `Industry Standards, Security Posture and Best Practices in ${courseTitle}`,
          ],
          keyCompetencies: ['Critical analysis', 'Performance tuning', 'Standard adherence'],
          practicalExerciseFocus: ['Diagnostic evaluation', 'Optimization and refactoring lab'],
        },
        {
          stageNumber: 5,
          stageName: `Synthesis & Real-World Case Studies in ${courseTitle}`,
          theme: `Integrated applications, comprehensive project work, case studies and emerging directions in ${courseTitle}`,
          bloomLevel: 'CREATE',
          typicalSessionTitles: [
            `Integrated System Synthesis and Case Studies in ${courseTitle}`,
            `Comprehensive Project Execution and Future Horizons in ${courseTitle}`,
          ],
          keyCompetencies: ['System synthesis', 'Case study resolution', 'Comprehensive project delivery'],
          practicalExerciseFocus: ['Integrated case project', 'Final project demonstration'],
        },
      ];
  }
}

// ---------------------------------------------------------------------------
// Course Learning Outcomes Builder
// ---------------------------------------------------------------------------

function buildCourseLearningOutcomes(
  courseTitle: string,
  domain: SubjectDomainCategory,
  level: LearnerLevel,
  lang: string,
  understanding?: SubjectUnderstanding
) {
  switch (domain) {
    case 'LANGUAGE_LEARNING':
      return [
        {
          outcomeCode: 'CLO-1',
          description: 'Pronounce sounds, master basic phonetic rules, and engage in standard everyday greetings and courtesy formulas.',
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: 'Formulate expressions for numbers, calendar dates, clock times, age, nationalities, and personal profiles.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: 'Apply grammatical gender, definite and indefinite articles, core auxiliary verbs (to be, to have), and standard negation.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: 'Construct cohesive dialogues to describe family members, daily actions with regular verbs, and conduct café/dining interactions.',
          bloomLevel: 'CREATE' as const,
        },
      ];

    case 'ARTS_MEDIA':
      return [
        {
          outcomeCode: 'CLO-1',
          description: 'Operate camera controls and balance the exposure triangle (aperture, shutter speed, ISO) across varied lighting scenarios.',
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: 'Select optical focal lengths and apply compositional geometry (rule of thirds, leading lines, framing) to direct visual attention.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: 'Control natural lighting, diffusers, reflectors, and environmental portraiture techniques to capture expressive subjects.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: 'Develop RAW captures non-destructively, execute color grading, and curate a cohesive final exhibition portfolio.',
          bloomLevel: 'CREATE' as const,
        },
      ];
    case 'PROGRAMMING_FUNDAMENTALS': {
      const isJava = Boolean(/java\b/i.test(lang) || /java\b/i.test(courseTitle));
      const isPython = Boolean(/python\b/i.test(lang) || /python\b/i.test(courseTitle));

      if (isJava) {
        return [
          {
            outcomeCode: 'CLO-1',
            description: 'Analyze computational problems, formulate algorithms, and implement structured solutions using Java platform tools and JVM lifecycle.',
            bloomLevel: 'UNDERSTAND' as const,
          },
          {
            outcomeCode: 'CLO-2',
            description: 'Construct robust Java programs utilizing primitive data types, Scanner console I/O, operators, and control flow branching and loops.',
            bloomLevel: 'APPLY' as const,
          },
          {
            outcomeCode: 'CLO-3',
            description: 'Decompose complex software solutions into modular Java methods, managing pass-by-value semantics, method overloading, and return values.',
            bloomLevel: 'APPLY' as const,
          },
          {
            outcomeCode: 'CLO-4',
            description: 'Process sequential and tabular data collections effectively using 1D/2D arrays and string manipulation with Java String and StringBuilder APIs.',
            bloomLevel: 'ANALYZE' as const,
          },
          {
            outcomeCode: 'CLO-5',
            description: 'Apply object-oriented principles including class design, encapsulation, constructors, inheritance, polymorphism, and interfaces in Java.',
            bloomLevel: 'ANALYZE' as const,
          },
          {
            outcomeCode: 'CLO-6',
            description: 'Implement robust exception handling, text file I/O operations, and synthesize a complete modular Java application.',
            bloomLevel: 'CREATE' as const,
          },
        ];
      }

      if (isPython) {
        return [
          {
            outcomeCode: 'CLO-1',
            description: 'Analyze computational problems and implement Python scripts utilizing the interactive REPL and interpreted execution model.',
            bloomLevel: 'UNDERSTAND' as const,
          },
          {
            outcomeCode: 'CLO-2',
            description: 'Construct programs using dynamic variable binding, formatted console I/O, operators, and indented control flow branching and loops in Python.',
            bloomLevel: 'APPLY' as const,
          },
          {
            outcomeCode: 'CLO-3',
            description: 'Decompose code into modular functions with default arguments, *args, **kwargs, docstrings, and LEGB scope management.',
            bloomLevel: 'APPLY' as const,
          },
          {
            outcomeCode: 'CLO-4',
            description: 'Manipulate Pythonic data structures including lists, slicing, list comprehensions, tuples, sets, and dictionaries.',
            bloomLevel: 'ANALYZE' as const,
          },
          {
            outcomeCode: 'CLO-5',
            description: 'Design object-oriented classes with __init__, instance attributes, methods, single inheritance, and special magic methods in Python.',
            bloomLevel: 'ANALYZE' as const,
          },
          {
            outcomeCode: 'CLO-6',
            description: 'Implement safe text file I/O using context managers, structured try-except error handling, and complete Python application synthesis.',
            bloomLevel: 'CREATE' as const,
          },
        ];
      }

      return [
        {
          outcomeCode: 'CLO-1',
          description: `Analyze computational problems, formulate algorithmic solutions, and translate logic into structured ${lang || 'programming'} code.`,
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: `Construct robust programs utilizing appropriate data types, formatted I/O, operators, and control flow constructs (decisions and loops).`,
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: `Decompose complex software solutions into modular functions, managing variable scope, parameter passing, and library functions.`,
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: `Process structured and sequential data collections effectively using single and multi-dimensional arrays, strings, and searching algorithms.`,
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-5',
          description: `Implement memory addressing operations with pointers, composite user-defined structures, and dynamic memory allocation.`,
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-6',
          description: `Design, debug, test, and document an integrated persistent application utilizing file handling streams and clean programming practices.`,
          bloomLevel: 'CREATE' as const,
        },
      ];
    }

    case 'SYSTEMS_NETWORKING':
      return [
        {
          outcomeCode: 'CLO-1',
          description: 'Explain computer network topologies, protocol hierarchies, and the layered encapsulation functions of the OSI and TCP/IP models.',
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: 'Apply data link layer principles, error detection techniques, medium access control, and Ethernet switching in local area networks.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: 'Design IPv4 and IPv6 subnetting schemes using VLSM/CIDR notation and configure static and dynamic routing protocols (RIP/OSPF).',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: 'Analyze transport layer protocols (TCP and UDP) regarding connection establishment, reliability, sliding-window flow control, and congestion.',
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-5',
          description: 'Evaluate essential application layer services including DNS, HTTP/HTTPS, DHCP, and email protocol interactions using packet analysis tools.',
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-6',
          description: 'Formulate network security mechanisms, firewall access control lists (ACLs), NAT translations, and troubleshooting procedures.',
          bloomLevel: 'CREATE' as const,
        },
      ];

    case 'DATA_STRUCTURES_ALGORITHMS':
      return [
        {
          outcomeCode: 'CLO-1',
          description: `Evaluate asymptotic computational complexity (Big-O) of algorithms and characterize time-space trade-offs in ${lang || 'Java'}.`,
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: 'Implement linear data structures including dynamic arrays, singly/doubly linked lists, stacks, and queues to solve computing problems.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: 'Apply recursive divide-and-conquer algorithms, comparative sorting techniques (merge sort, quick sort), and binary search strategies.',
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: 'Analyze non-linear hierarchical structures including Binary Search Trees (BST), balanced AVL trees, and Binary Heaps.',
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-5',
          description: 'Construct graph representations and implement traversal algorithms (BFS and DFS) and shortest path computations (Dijkstra).',
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-6',
          description: 'Synthesize optimal combinations of data structures, hashing techniques, and algorithmic paradigms into an efficient software solution.',
          bloomLevel: 'CREATE' as const,
        },
      ];

    default:
      return [
        {
          outcomeCode: 'CLO-1',
          description: `Articulate foundational theories, operational concepts, and core methodologies of ${courseTitle}.`,
          bloomLevel: 'UNDERSTAND' as const,
        },
        {
          outcomeCode: 'CLO-2',
          description: `Apply standard techniques, domain workflows, and procedural instruments in ${courseTitle}.`,
          bloomLevel: 'APPLY' as const,
        },
        {
          outcomeCode: 'CLO-3',
          description: `Analyze systems, identify operational bottlenecks, and evaluate domain solutions in ${courseTitle}.`,
          bloomLevel: 'ANALYZE' as const,
        },
        {
          outcomeCode: 'CLO-4',
          description: `Design and deliver integrated projects adhering to quality standards and industry best practices in ${courseTitle}.`,
          bloomLevel: 'CREATE' as const,
        },
      ];
  }
}

// ---------------------------------------------------------------------------
// Theory Module Blueprints
// ---------------------------------------------------------------------------

function buildTheoryModuleBlueprints(
  courseTitle: string,
  domain: SubjectDomainCategory,
  level: LearnerLevel,
  lang: string,
  tool: string | null,
  understanding?: SubjectUnderstanding
) {
  switch (domain) {
    case 'PROGRAMMING_FUNDAMENTALS': {
      const isJava = Boolean(/java\b/i.test(lang) || /java\b/i.test(courseTitle));
      const isPython = Boolean(/python\b/i.test(lang) || /python\b/i.test(courseTitle));
      const isC = Boolean((/^c$/i.test(lang) || /\b(using c|in c|c programming|ansi c)\b/i.test(courseTitle)) && !isJava && !isPython);

      if (isJava) {
        return buildJavaTheoryModules(level);
      }
      if (isPython) {
        return buildPythonTheoryModules(level);
      }
      if (isC) {
        return buildCTheoryModules(level);
      }
      return buildGenericProgrammingTheoryModules(lang || 'Programming', level);
    }

    case 'SYSTEMS_NETWORKING':
      return [
        {
          moduleNumber: 1,
          title: 'Network Architectures, Physical Layer & Data Link Protocols',
          description: 'Network topologies, OSI 7-layer model, TCP/IP protocol suite, transmission media, framing, error control, and Ethernet switching.',
          sessionBlueprints: [
            {
              sessionNumber: 1,
              title: 'Introduction to Computer Networks and Topologies',
              objectives: [
                'Explain network categories (LAN, MAN, WAN), network topologies (Star, Mesh, Bus), and client-server architectures.',
                'Understand transmission media, throughput, latency, bandwidth-delay product, and packet switching.',
              ],
              topics: [{
                title: 'Network Topologies & Transmission',
                description: 'Overview of network architectures, physical topologies, transmission media, and switching methods.',
                subtopics: ['LAN, MAN, WAN Architectures', 'Star, Mesh, Bus and Hybrid Topologies', 'Transmission Media (Twisted Pair, Fiber, Wireless)', 'Circuit vs Packet Switching'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 2,
              title: 'Layered Reference Models: OSI 7-Layer and TCP/IP Architecture',
              objectives: [
                'Analyze the functions, responsibilities, and protocol data units (PDUs) of each OSI layer.',
                'Compare the OSI model with the practical 4-layer/5-layer TCP/IP protocol stack and packet encapsulation.',
              ],
              topics: [{
                title: 'OSI & TCP/IP Layering',
                description: 'Encapsulation, decapsulation, header addition, layer responsibilities, and PDU naming.',
                subtopics: ['OSI 7-Layer Architecture', 'TCP/IP Protocol Suite', 'Encapsulation and Decapsulation Process', 'Protocol Data Units (Bits, Frames, Packets, Segments)'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 3,
              title: 'Data Link Layer: Framing, Error Control and Flow Control',
              objectives: [
                'Explain data link layer framing techniques, byte stuffing, and bit stuffing.',
                'Compute error detection checksums using Cyclic Redundancy Check (CRC) and evaluate Stop-and-Wait and Sliding Window protocols.',
              ],
              topics: [{
                title: 'Framing & Error Control',
                description: 'Bit stuffing, byte stuffing, parity checks, CRC calculation, and sliding window flow control.',
                subtopics: ['Framing and Stuffing Techniques', 'Cyclic Redundancy Check (CRC) Polynomials', 'Stop-and-Wait Flow Control', 'Go-Back-N and Selective Repeat'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 4,
              title: 'Ethernet, Medium Access Control (MAC) and Local Area Switching',
              objectives: [
                'Analyze multiple access protocols including CSMA/CD and CSMA/CA.',
                'Describe Ethernet framing, 48-bit MAC addressing, switch learning tables, and collision domains.',
              ],
              topics: [{
                title: 'MAC & Ethernet Switching',
                description: 'Medium access mechanisms, Ethernet standards, MAC format, broadcast vs collision domains, and transparent switching.',
                subtopics: ['CSMA/CD Protocol Mechanics', 'Ethernet Frame Format and MAC Addressing', 'Switch Learning and Forwarding Tables', 'Collision Domains vs Broadcast Domains'],
              }],
              cloCode: 'CLO-2',
            },
          ],
        },
        {
          moduleNumber: 2,
          title: 'Network Layer: Addressing, Subnetting & Routing Protocols',
          description: 'IPv4 header architecture, classful vs classless addressing, VLSM subnetting, CIDR notation, ARP, ICMP, and routing algorithms.',
          sessionBlueprints: [
            {
              sessionNumber: 5,
              title: 'Network Layer Principles and IPv4 Addressing',
              objectives: [
                'Examine IPv4 header fields, fragmentation, Time-to-Live (TTL), and classful IP addressing.',
                'Describe Address Resolution Protocol (ARP) operations and mapping between IP and MAC addresses.',
              ],
              topics: [{
                title: 'IPv4 & Address Resolution',
                description: 'IPv4 header layout, MTU and fragmentation, ARP request/reply workflow, and ARP cache.',
                subtopics: ['IPv4 Header Fields and Functions', 'IP Packet Fragmentation and TTL', 'Classful IPv4 Addressing (A, B, C, D, E)', 'Address Resolution Protocol (ARP) Operations'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 6,
              title: 'Subnetting, Variable-Length Subnet Masks (VLSM) and CIDR',
              objectives: [
                'Design hierarchical IP subnet allocations using custom subnet masks and CIDR notation (/24, /27, /30).',
                'Calculate network address, broadcast address, valid host range, and perform VLSM partitioning.',
              ],
              topics: [{
                title: 'Subnet Design & CIDR',
                description: 'Subnet calculations, borrowing host bits, VLSM design methodology, and route summarization.',
                subtopics: ['Subnet Mask Calculation and Binary Math', 'CIDR Notation and Supernetting', 'VLSM Design for Multi-Branch Topologies', 'Network and Broadcast Address Calculation'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 7,
              title: 'Routing Algorithms: Distance Vector and Link State Protocols',
              objectives: [
                'Compare static vs dynamic routing and interior vs exterior gateway routing.',
                'Analyze Bellman-Ford (RIP) distance vector algorithm and Dijkstra’s (OSPF) link-state shortest path first algorithm.',
              ],
              topics: [{
                title: 'Routing Algorithms & Protocols',
                description: 'Routing tables, convergence time, Routing Information Protocol (RIP), Open Shortest Path First (OSPF), and BGP basics.',
                subtopics: ['Static vs Dynamic Routing Tables', 'Distance Vector Routing and Count-to-Infinity', 'Link State Routing & Dijkstra Algorithm', 'OSPF Areas and Border Gateway Protocol (BGP) Basics'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 8,
              title: 'IPv6 Architecture and Control Protocols (ICMP)',
              objectives: [
                'Explain IPv6 address representation, hexadecimal colon notation, header simplification, and dual-stack migration.',
                'Evaluate Internet Control Message Protocol (ICMPv4 and ICMPv6) for diagnostic messaging (ping, traceroute).',
              ],
              topics: [{
                title: 'IPv6 & ICMP Diagnostics',
                description: '128-bit addressing, neighbor discovery, ICMP echo request/reply, and TTL expiration.',
                subtopics: ['IPv6 Address Structure and Colon Notation', 'IPv6 Simplified Header and Flow Labels', 'ICMP Echo, Unreachable and Time Exceeded', 'Traceroute and Ping Mechanics'],
              }],
              cloCode: 'CLO-3',
            },
          ],
        },
        {
          moduleNumber: 3,
          title: 'Transport Layer Protocols & Reliability Mechanics',
          description: 'End-to-end transport communication, port numbers, TCP 3-way handshake, connection termination, sliding-window flow control, congestion management, and UDP.',
          sessionBlueprints: [
            {
              sessionNumber: 9,
              title: 'Transport Layer Services, Ports and Multiplexing',
              objectives: [
                'Explain process-to-process communication, sockets, port numbers (well-known, registered, dynamic), and multiplexing.',
                'Compare connection-oriented (TCP) and connectionless (UDP) transport paradigms.',
              ],
              topics: [{
                title: 'Transport Services & Sockets',
                description: 'Port multiplexing, socket abstraction, transport header structure, and transport layer metrics.',
                subtopics: ['Process Addressing and Sockets', 'Well-Known Ports (80, 443, 22, 53)', 'Multiplexing and Demultiplexing', 'TCP vs UDP Functional Comparison'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 10,
              title: 'Transmission Control Protocol (TCP): Connection and Reliability',
              objectives: [
                'Diagram the TCP 3-way handshake (SYN, SYN-ACK, ACK) and 4-way connection termination (FIN, ACK).',
                'Explain TCP sequence numbers, acknowledgement numbers, cumulative acknowledgements, and sliding-window flow control.',
              ],
              topics: [{
                title: 'TCP Mechanics & Flow Control',
                description: 'TCP header flags, sequence tracking, window size field, receiver buffer management, and retransmission timers.',
                subtopics: ['TCP Header Flags (SYN, ACK, FIN, RST, PSH, URG)', 'Three-Way Handshake and Connection Teardown', 'Sequence and Acknowledgement Number Arithmetic', 'Sliding Window Flow Control Mechanics'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 11,
              title: 'TCP Congestion Control and User Datagram Protocol (UDP)',
              objectives: [
                'Analyze TCP congestion collapse prevention: Slow Start, Congestion Avoidance, Fast Retransmit, and Fast Recovery.',
                'Examine UDP lightweight datagram header, checksum calculation, and real-time streaming application suitability.',
              ],
              topics: [{
                title: 'Congestion Control & UDP',
                description: 'Congestion window (cwnd), threshold (ssthresh), packet drop detection, and UDP simplicity.',
                subtopics: ['Slow Start and Congestion Avoidance Algorithms', 'Fast Retransmit and Fast Recovery', 'UDP Datagram Header and Checksum', 'Real-Time Protocols (RTP, VoIP) over UDP'],
              }],
              cloCode: 'CLO-4',
            },
          ],
        },
        {
          moduleNumber: 4,
          title: 'Application Layer Services, Network Security & Troubleshooting',
          description: 'DNS resolution, HTTP/HTTPS web architecture, email protocols (SMTP, IMAP), DHCP host assignment, firewalls, NAT, TLS, and network diagnostics.',
          sessionBlueprints: [
            {
              sessionNumber: 12,
              title: 'Domain Name System (DNS) and Resolution Hierarchy',
              objectives: [
                'Explain the hierarchical DNS namespace: root servers, top-level domain (TLD) servers, and authoritative nameservers.',
                'Differentiate recursive and iterative DNS queries, DNS record types (A, AAAA, CNAME, MX, NS), and DNS caching.',
              ],
              topics: [{
                title: 'DNS Resolution Architecture',
                description: 'Hierarchical tree, DNS query workflows, caching resolvers, TTL values, and common record types.',
                subtopics: ['Hierarchical DNS Namespace Architecture', 'Recursive vs Iterative Query Resolution', 'Resource Records (A, AAAA, CNAME, MX, PTR)', 'DNS Caching and TTL Expiration'],
              }],
              cloCode: 'CLO-5',
            },
            {
              sessionNumber: 13,
              title: 'Web Protocols (HTTP/HTTPS) and Dynamic Host Configuration (DHCP)',
              objectives: [
                'Examine HTTP methods (GET, POST), status codes, request/response headers, and HTTPS TLS encryption.',
                'Trace the DHCP DORA process (Discover, Offer, Request, Acknowledge) for automatic IP assignment.',
              ],
              topics: [{
                title: 'HTTP, TLS & DHCP Operations',
                description: 'Web communication lifecycle, TLS certificate trust, statelessness and cookies, and DHCP leasing.',
                subtopics: ['HTTP Request and Response Header Anatomy', 'HTTPS and TLS Handshake Fundamentals', 'Stateless Architecture and Session Cookies', 'DHCP DORA Workflow and Lease Renewal'],
              }],
              cloCode: 'CLO-5',
            },
            {
              sessionNumber: 14,
              title: 'Network Security: Firewalls, ACLs and Network Address Translation (NAT)',
              objectives: [
                'Design packet-filtering firewall Access Control Lists (ACLs) to permit or deny specific IP and port traffic.',
                'Explain private IP address spaces (RFC 1918) and Network Address Translation (Static NAT, Dynamic NAT, PAT).',
              ],
              topics: [{
                title: 'Security & Address Translation',
                description: 'Stateless vs stateful inspection, inbound/outbound ACL rules, PAT port overloading, and perimeter security.',
                subtopics: ['Private IP Spaces (RFC 1918)', 'Network Address Translation (NAT) and Port Address Translation (PAT)', 'Standard and Extended Access Control Lists (ACLs)', 'Stateful Packet Inspection vs Stateless Filtering'],
              }],
              cloCode: 'CLO-6',
            },
            {
              sessionNumber: 15,
              title: 'Network Diagnostics, Performance Analysis and Troubleshooting Synthesis',
              objectives: [
                'Conduct systematic network troubleshooting using protocol analyzers (Wireshark) and command-line utilities.',
                'Synthesize network design knowledge to diagnose connectivity failure, packet drops, and performance bottlenecks.',
              ],
              topics: [{
                title: 'Troubleshooting & Packet Analysis',
                description: 'Network baseline capture, packet filtering syntax, troubleshooting methodology, and network topology analysis.',
                subtopics: ['Systematic Troubleshooting Methodology (OSI Model Approach)', 'Wireshark Packet Capture and Display Filters', 'CLI Utilities: ping, traceroute, netstat, arp, ipconfig', 'End-to-End Network Scenario Analysis'],
              }],
              cloCode: 'CLO-6',
            },
          ],
        },
      ];

    case 'LANGUAGE_LEARNING': {
      const isFrench = /french/i.test(courseTitle);
      return [
        {
          moduleNumber: 1,
          title: isFrench ? 'French Alphabet, Sounds & Everyday Greetings' : 'Alphabet, Sounds & Everyday Greetings',
          description: 'Phonetics, basic pronunciation rules, formal and informal greetings, introductions, and courtesy expressions.',
          sessionBlueprints: [
            {
              sessionNumber: 1,
              title: isFrench ? 'French Alphabet, Pronunciation & Basic Nasal Vowels' : 'Alphabet, Phonetics & Fundamental Sounds',
              objectives: [
                'Identify and pronounce the alphabet and key phonetic sound distinctions.',
                'Distinguish basic vowel combinations, silent final consonants, and nasal sounds.',
              ],
              topics: [{
                title: 'Phonetics & Alphabet',
                description: 'Alphabet articulation, vowel combinations, and pronunciation rules.',
                subtopics: ['Alphabet Articulation', 'Nasal Vowels (an, in, on, un)', 'Silent Letters & Accents (é, è, ê, ç)', 'Phonetic Sound Drills'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 2,
              title: isFrench ? 'Formal and Informal Greetings, Salutations & Farewells' : 'Greetings, Salutations & Farewells',
              objectives: [
                'Use appropriate formal (vous) and informal (tu) greetings in social contexts.',
                'Employ common salutations for different times of day and express polite farewells.',
              ],
              topics: [{
                title: 'Greetings & Courtesies',
                description: 'Contextual greetings, daily salutations, and polite farewell formulas.',
                subtopics: ['Formal vs Informal Greetings (Bonjour, Salut)', 'Time-Based Salutations (Bonsoir, Bonne nuit)', 'Farewell Expressions (Au revoir, À bientôt)', 'Cultural Etiquette & Handshakes/Bises'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 3,
              title: isFrench ? 'Politeness Formulas, Classroom Language & Courtesy' : 'Politeness Phrases & Courtesy Expressions',
              objectives: [
                'Express gratitude, requests, apologies, and basic classroom questions politely.',
                'Utilize standard courteous phrases in interactions with native speakers.',
              ],
              topics: [{
                title: 'Polite Expressions',
                description: 'Key courtesy words, asking for repetition, and expressing gratitude.',
                subtopics: ['Please & Thank You (S\'il vous plaît, Merci beaucoup)', 'Pardons & Apologies (Pardon, Excusez-moi)', 'Asking for Clarification (Répétez s\'il vous plaît)', 'Basic Classroom Commands & Inquiries'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 4,
              title: isFrench ? 'Personal Introductions, Asking Names & Simple Exchanges' : 'Self-Introductions & Simple Exchanges',
              objectives: [
                'Introduce oneself by stating name, origin, and asking a partner\'s identity.',
                'Conduct a short introductory dialogue in a pair or group setting.',
              ],
              topics: [{
                title: 'Introductions & Dialogue',
                description: 'Name stating formulas, asking questions about identity, and basic social interaction.',
                subtopics: ['Stating Name (Je m\'appelle...)', 'Asking Someone\'s Name (Comment vous appelez-vous?)', 'Introducing Another Person (Voici, C\'est...)', 'Pair Introduction Dialogue Practice'],
              }],
              cloCode: 'CLO-1',
            },
          ],
        },
        {
          moduleNumber: 2,
          title: isFrench ? 'Numbers, Calendar, Time & Personal Identity' : 'Numbers, Calendar & Personal Identity',
          description: 'Cardinal numbers, days of the week, months, asking and giving age, and basic personal profile information.',
          sessionBlueprints: [
            {
              sessionNumber: 5,
              title: isFrench ? 'Cardinal Numbers 0 to 100 & Counting in French' : 'Numbers 0 to 100 & Numerical Calculations',
              objectives: [
                'Count and write numbers from 0 to 100 with accurate pronunciation.',
                'Use numbers in prices, telephone numbers, and basic quantities.',
              ],
              topics: [{
                title: 'Numbers & Counting',
                description: 'Numerical sequencing, compound numbers, and pronunciation of digits.',
                subtopics: ['Digits 0 to 20', 'Multiples of Ten (20 to 60)', 'Special Number Formations (70, 80, 90)', 'Phone Numbers and Numerical Dictation'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 6,
              title: isFrench ? 'Days of the Week, Months, Seasons & Expressing Dates' : 'Days, Months, Seasons & Calendar Dates',
              objectives: [
                'Recite days of the week, months of the year, and four seasons.',
                'State current dates, birthdays, and calendar schedules accurately.',
              ],
              topics: [{
                title: 'Calendar & Dates',
                description: 'Days, months, seasonal changes, and date construction syntax.',
                subtopics: ['Days of the Week (Lundi to Dimanche)', 'Months of the Year & Seasons', 'Formulating Calendar Dates (C\'est le...)', 'Birthdays & National Holidays'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 7,
              title: isFrench ? 'Asking and Giving Age with Avoir (J\'ai 20 ans)' : 'Asking & Giving Age and Personal Metrics',
              objectives: [
                'Use the auxiliary verb avoir to ask for and express age correctly.',
                'Distinguish English "I am" from French "J\'ai" in age expressions.',
              ],
              topics: [{
                title: 'Age & Auxiliary Avoir',
                description: 'Conjugation of avoir in present tense for age expressions.',
                subtopics: ['Conjugation of Avoir (J\'ai, tu as, il/elle a)', 'Asking Age (Quel âge as-tu / avez-vous?)', 'Stating Age with Years (Ans)', 'Common Pitfalls: Avoir vs Être for Age'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 8,
              title: isFrench ? 'Nationalities, Professions & Identity Descriptions' : 'Nationalities, Professions & Identity',
              objectives: [
                'State one\'s nationality, country of origin, and profession.',
                'Apply gender agreement rules to nationalities and profession nouns.',
              ],
              topics: [{
                title: 'Nationalities & Professions',
                description: 'Country prepositions, nationality adjectives, and profession vocabulary.',
                subtopics: ['Countries & Prepositions (En, Au, Aux)', 'Nationality Adjectives & Gender Forms', 'Common Professions & Vocations', 'Describing Personal Background'],
              }],
              cloCode: 'CLO-2',
            },
          ],
        },
        {
          moduleNumber: 3,
          title: isFrench ? 'Grammar Foundations: Nouns, Articles & Essential Verbs' : 'Grammar Foundations: Articles, Gender & Core Verbs',
          description: 'Grammatical gender, definite/indefinite articles, core verbs (to be, to have), and basic negation.',
          sessionBlueprints: [
            {
              sessionNumber: 9,
              title: isFrench ? 'Gender of Nouns & Definite Articles (le, la, l\', les)' : 'Noun Genders & Definite Articles',
              objectives: [
                'Identify masculine and feminine noun endings in the target language.',
                'Apply definite articles correctly with singular, vowel-starting, and plural nouns.',
              ],
              topics: [{
                title: 'Noun Gender & Definite Articles',
                description: 'Gender identification patterns and definite article usage.',
                subtopics: ['Concept of Grammatical Gender', 'Definite Articles: le, la, l\', les', 'Common Gender Endings and Exceptions', 'Plural Noun Formation (-s, -x)'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 10,
              title: isFrench ? 'Indefinite Articles (un, une, des) & Simple Negation' : 'Indefinite Articles & Negation Syntax',
              objectives: [
                'Utilize indefinite articles (un, une, des) for non-specific items.',
                'Construct negative sentences using the standard negation sandwich (ne ... pas).',
              ],
              topics: [{
                title: 'Indefinite Articles & Negation',
                description: 'Indefinite article syntax, transformation in negative sentences, and sentence structure.',
                subtopics: ['Indefinite Articles: un, une, des', 'Negation Structure: Ne + Verb + Pas', 'Article Change to "De" in Negative Statements', 'Translating Affirmative to Negative Sentences'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 11,
              title: isFrench ? 'Core Auxiliary Verbs: Être (To Be) & Avoir (To Have)' : 'Core Auxiliary Verbs: To Be and To Have',
              objectives: [
                'Master the complete present tense conjugation of être and avoir.',
                'Form basic descriptive and possessive sentences with both irregular verbs.',
              ],
              topics: [{
                title: 'Conjugation of Être & Avoir',
                description: 'Full paradigm of irregular auxiliaries, pronoun subjects, and sentence construction.',
                subtopics: ['Conjugation of Être (Je suis, tu es, il est...)', 'Conjugation of Avoir (J\'ai, tu as, il a...)', 'Describing State of Being vs Possession', 'Subject Pronouns (Je, Tu, Il, Elle, Nous, Vous, Ils, Elles)'],
              }],
              cloCode: 'CLO-3',
            },
          ],
        },
        {
          moduleNumber: 4,
          title: isFrench ? 'Family, Food & Situational Communication' : 'Family, Food & Situational Communication',
          description: 'Family members, regular -ER verbs, ordering food in cafes, and integrated situational dialogues.',
          sessionBlueprints: [
            {
              sessionNumber: 12,
              title: isFrench ? 'Family Members & Possessive Adjectives (mon, ma, mes)' : 'Family Relationships & Possessives',
              objectives: [
                'Describe family relationships and household members.',
                'Apply possessive adjectives agreeing with the gender and number of the noun possessed.',
              ],
              topics: [{
                title: 'Family & Possessives',
                description: 'Immediate and extended family terms, possessive adjective system.',
                subtopics: ['Immediate Family Vocabulary (Père, Mère, Frère, Sœur)', 'Possessive Adjectives: mon, ma, mes / ton, ta, tes', 'Possessive Forms: son, sa, ses', 'Describing One\'s Family Members'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 13,
              title: isFrench ? 'Regular -ER Verbs in Present Tense (Parler, Habiter, Aimer)' : 'Regular Action Verbs & Daily Activities',
              objectives: [
                'Conjugate first-group regular -ER verbs in the present indicative tense.',
                'Express personal preferences, habits, and daily actions.',
              ],
              topics: [{
                title: 'Regular -ER Verbs',
                description: 'Stem and ending rules (-e, -es, -e, -ons, -ez, -ent), common action verbs.',
                subtopics: ['Conjugation Pattern of -ER Verbs', 'Common Verbs: Parler, Habiter, Travailler, Écouter', 'Expressing Likes and Dislikes (Aimer, Adorer, Détester)', 'Forming Simple Complete Declarative Sentences'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 14,
              title: isFrench ? 'Food, Café Culture & Ordering in a Restaurant' : 'Food, Dining & Restaurant Conversations',
              objectives: [
                'Name common foods, beverages, meals, and table utensils.',
                'Order food and beverages politely in a cafe or restaurant setting.',
              ],
              topics: [{
                title: 'Food & Dining Out',
                description: 'Culinary vocabulary, café ordering protocols, partitive articles, and paying the bill.',
                subtopics: ['Food and Beverage Vocabulary', 'Partitive Articles (du, de la, des)', 'Ordering in a Café (Je voudrais, S\'il vous plaît)', 'Asking for the Check (L\'addition, s\'il vous plaît)'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 15,
              title: isFrench ? 'Integrated Conversational Dialogues & French Immersion' : 'Integrated Conversational Practice & Review',
              objectives: [
                'Synthesize learned vocabulary, grammar, and pronunciation into comprehensive pair dialogues.',
                'Demonstrate functional conversational competence in everyday situational scenarios.',
              ],
              topics: [{
                title: 'Conversational Synthesis',
                description: 'Multi-turn dialogue execution, situational simulations, and language review.',
                subtopics: ['Simulated Real-World Social Exchanges', 'Travel, Café, and Shopping Role-Plays', 'Common Idiomatic Expressions & Etiquette', 'Comprehensive Beginner Course Review'],
              }],
              cloCode: 'CLO-4',
            },
          ],
        },
      ];
    }

    case 'ARTS_MEDIA': {
      return [
        {
          moduleNumber: 1,
          title: 'Camera Anatomy & The Exposure Triangle',
          description: 'Camera types, sensor formats, shutter speed, aperture, and ISO sensitivity.',
          sessionBlueprints: [
            {
              sessionNumber: 1,
              title: 'Camera Anatomy, Sensor Types & Essential Controls',
              objectives: [
                'Identify major camera parts, dials, sensor formats (Full Frame, APS-C, Micro 4/3), and shooting modes.',
                'Operate manual and semi-manual shooting modes (M, Av/A, Tv/S, P).',
              ],
              topics: [{
                title: 'Camera Systems & Controls',
                description: 'DSLR vs Mirrorless, mechanical shutter, electronic shutter, and sensor formats.',
                subtopics: ['Camera Anatomy & Ergonomics', 'Full Frame vs Crop Sensors', 'Shooting Mode Dial (Manual, Priority, Program)', 'RAW vs JPEG Formats'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 2,
              title: 'Aperture, F-Stops & Depth of Field Control',
              objectives: [
                'Explain how aperture controls both light transmission and physical depth of field.',
                'Select appropriate f-stops for shallow bokeh portraits versus sharp edge-to-edge landscapes.',
              ],
              topics: [{
                title: 'Aperture & Depth of Field',
                description: 'F-stop progression, optical diaphragms, circle of confusion, and background blur.',
                subtopics: ['F-Stop Scale (f/1.4 to f/22)', 'Depth of Field Factors (Aperture, Distance, Focal Length)', 'Isolating Subjects with Wide Apertures', 'Maximizing Sharpness with Sweet Spot Apertures'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 3,
              title: 'Shutter Speed Dynamics, Motion Freeze & Creative Blur',
              objectives: [
                'Select appropriate shutter speeds to freeze high-speed action or create intentional motion blur.',
                'Prevent unintentional camera shake using reciprocal focal length shutter rules.',
              ],
              topics: [{
                title: 'Shutter Dynamics',
                description: 'Curtain shutters, exposure duration, motion capture, and handholding thresholds.',
                subtopics: ['Shutter Speed Increments', 'Freezing Motion (1/1000s and above)', 'Creative Long Exposure & Panning', 'Handheld Camera Shake Rule (1/focal length)'],
              }],
              cloCode: 'CLO-1',
            },
            {
              sessionNumber: 4,
              title: 'ISO Sensitivity, Sensor Gain & Digital Noise Management',
              objectives: [
                'Balance ISO settings against noise thresholds across varied lighting conditions.',
                'Analyze camera sensor signal-to-noise ratio and native base ISO benefits.',
              ],
              topics: [{
                title: 'ISO & Signal Gain',
                description: 'Digital amplification, chrominance and luminance noise, and dynamic range trade-offs.',
                subtopics: ['Base ISO vs High ISO Values', 'Luminance vs Chrominance Noise', 'Dynamic Range Preservation', 'Mastering the Exposure Triangle Balance'],
              }],
              cloCode: 'CLO-1',
            },
          ],
        },
        {
          moduleNumber: 2,
          title: 'Optics, Lenses & Compositional Geometry',
          description: 'Focal lengths, lens categories, autofocus systems, and geometric framing principles.',
          sessionBlueprints: [
            {
              sessionNumber: 5,
              title: 'Focal Length, Angle of View & Perspective Distortion',
              objectives: [
                'Compare ultra-wide, standard, telephoto, and macro focal length optical characteristics.',
                'Recognize wide-angle perspective stretching and telephoto background compression.',
              ],
              topics: [{
                title: 'Focal Lengths & Perspective',
                description: 'Optical field of view, focal length millimeters, and spatial compression.',
                subtopics: ['Focal Length Millimeters Explained', 'Wide-Angle Perspective Exaggeration', 'Telephoto Optical Compression', 'Choosing the Right Focal Length for the Scene'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 6,
              title: 'Prime vs Zoom Lenses & Maximum Apertures',
              objectives: [
                'Evaluate trade-offs between fixed focal length prime lenses and versatile zoom lenses.',
                'Understand variable vs constant aperture zooms in practical field shooting.',
              ],
              topics: [{
                title: 'Lens Architecture',
                description: 'Prime optical sharpness, zoom flexibility, and maximum lens apertures.',
                subtopics: ['Prime Lens Advantages (Sharpness, Speed)', 'Zoom Lens Versatility (Wide-to-Tele)', 'Constant vs Variable Aperture Zooms', 'Lens Mounts, Filters & Lens Care'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 7,
              title: 'Autofocus Systems, Focus Points & Manual Accuracy',
              objectives: [
                'Configure single-point, dynamic area, and tracking autofocus modes for still and moving subjects.',
                'Utilize focus peaking and magnification tools for pinpoint manual focus accuracy.',
              ],
              topics: [{
                title: 'Focusing Mechanics',
                description: 'Phase detection vs contrast detection AF, eye-tracking, and manual focus methods.',
                subtopics: ['AF-S / One-Shot vs AF-C / Continuous AF', 'Single-Point vs Zone AF Selection', 'Eye and Face Detection Tracking', 'Manual Focus Peaking & Focus Recheck'],
              }],
              cloCode: 'CLO-2',
            },
            {
              sessionNumber: 8,
              title: 'Compositional Geometry: Rule of Thirds, Leading Lines & Balance',
              objectives: [
                'Apply classical compositional guidelines to structure compelling visual narratives.',
                'Utilize leading lines, negative space, symmetry, and diagonals to direct viewer attention.',
              ],
              topics: [{
                title: 'Visual Composition',
                description: 'Frame geometry, grid placements, visual hierarchy, and balance.',
                subtopics: ['Rule of Thirds & Grid Alignment', 'Leading Lines & Eye Path Navigation', 'Negative Space & Visual Minimalism', 'Symmetry, Patterns & Deliberate Asymmetry'],
              }],
              cloCode: 'CLO-2',
            },
          ],
        },
        {
          moduleNumber: 3,
          title: 'Lighting Control, Exposure Metering & Shooting Genres',
          description: 'Natural light adaptation, flash techniques, metering modes, and genre-specific shooting workflows.',
          sessionBlueprints: [
            {
              sessionNumber: 9,
              title: 'Natural Light, Golden Hour & Directional Illumination',
              objectives: [
                'Harness directional qualities of sunlight across morning, midday, golden hour, and blue hour.',
                'Manage high contrast dynamic range using exposure compensation and exposure bracketing.',
              ],
              topics: [{
                title: 'Natural Light Mastery',
                description: 'Sun angles, hard vs soft light, golden hour color warmth, and shadow shaping.',
                subtopics: ['Hard vs Diffused Sunlight', 'Golden Hour & Blue Hour Magic', 'Backlighting, Silhouettes & Rim Light', 'Exposure Bracketing (AEB) & HDR Scenarios'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 10,
              title: 'Light Modification: Reflectors, Diffusers & Fill Flash',
              objectives: [
                'Manipulate ambient lighting using 5-in-1 reflectors, diffusers, and bounce cards.',
                'Employ on-camera or off-camera fill flash to balance harsh backlit scenes.',
              ],
              topics: [{
                title: 'Light Modification Tools',
                description: 'Reflector surfaces (silver, gold, white), scrim diffusers, and flash sync speed.',
                subtopics: ['Using Silver, Gold & White Reflectors', 'Diffusing Direct Harsh Sunlight', 'On-Camera Fill Flash Fundamentals', 'Sync Speed & Directional Fill Angles'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 11,
              title: 'Environmental Portraiture, Posing & Subject Interaction',
              objectives: [
                'Capture expressive portraits in authentic environmental settings.',
                'Guide natural subject posing, catchlight placement, and eye-level connection.',
              ],
              topics: [{
                title: 'Portraiture Essentials',
                description: 'Posing guidelines, environmental storytelling, focal length choices, and catchlights.',
                subtopics: ['Environmental Storytelling & Context', 'Natural Posing & Body Language Direction', 'Catchlights in Eyes & Flattering Angles', 'Lenses for Portraiture (50mm, 85mm, 135mm)'],
              }],
              cloCode: 'CLO-3',
            },
            {
              sessionNumber: 12,
              title: 'Landscape & Architecture: Hyperfocal Distance & Perspective',
              objectives: [
                'Compute and apply hyperfocal distance for maximum foreground-to-background sharpness.',
                'Correct converging vertical lines in architectural perspective capture.',
              ],
              topics: [{
                title: 'Landscape & Architectural Capture',
                description: 'Tripod technique, small aperture diffraction limits, circular polarizers, and neutral density.',
                subtopics: ['Hyperfocal Distance Calculation', 'Tripod Stability, Cable Release & Mirror Lockup', 'Using Circular Polarizers (CPL) & ND Filters', 'Perspective Correction in Architectural Framing'],
              }],
              cloCode: 'CLO-3',
            },
          ],
        },
        {
          moduleNumber: 4,
          title: 'Digital Darkroom, RAW Processing & Final Portfolio',
          description: 'RAW development, non-destructive editing, color grading, sharpening, and portfolio presentation.',
          sessionBlueprints: [
            {
              sessionNumber: 13,
              title: 'RAW File Processing & Non-Destructive Workflow',
              objectives: [
                'Import, organize, and develop uncompressed RAW captures in digital darkroom software.',
                'Understand histogram reading, clipping warnings, and 16-bit color depth benefits.',
              ],
              topics: [{
                title: 'RAW Processing Fundamentals',
                description: 'RAW sensor data, non-destructive catalog workflows, exposure recovery, and white balance.',
                subtopics: ['Reading the RGB Histogram', 'Highlight and Shadow Recovery', 'White Balance & Tint Correction', 'Lens Profile Distortion Corrections'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 14,
              title: 'Tone Curves, Color Grading & Selective Adjustments',
              objectives: [
                'Master S-curves for contrast refinement and adjust HSL channels for creative color palettes.',
                'Apply local masking (graduated, radial, brush) to enhance specific subject regions.',
              ],
              topics: [{
                title: 'Color Grading & Masking',
                description: 'Tone curves, hue-saturation-luminance (HSL), color grading wheels, and brush masking.',
                subtopics: ['Parametric and Point Tone Curves', 'HSL Channel Adjustments', 'Radial & Linear Gradient Masking', 'Output Sharpening and Noise Reduction'],
              }],
              cloCode: 'CLO-4',
            },
            {
              sessionNumber: 15,
              title: 'Portfolio Curation, Exhibition Printing & Creative Critique',
              objectives: [
                'Curate a cohesive body of photographic work with visual consistency and artistic intent.',
                'Prepare files for exhibition print resolution, color profiles (sRGB vs AdobeRGB), and articulate peer critiques.',
              ],
              topics: [{
                title: 'Portfolio Curation & Critique',
                description: 'Image sequencing, storytelling cohesion, print preparation, and critical critique.',
                subtopics: ['Curating a Cohesive Photographic Series', 'Color Spaces: sRGB vs AdobeRGB vs ProPhoto', 'Resolution & DPI for Large Format Printing', 'Formal Peer Review & Constructive Critique'],
              }],
              cloCode: 'CLO-4',
            },
          ],
        },
      ];
    }

    default: {
      // Clean pedagogical synthesis for ANY arbitrary subject without generic academic filler
      const stages = [
        {
          title: `Foundational Principles & Core Concepts in ${courseTitle}`,
          desc: `Key terminology, fundamental concepts, entry-level techniques, and domain context of ${courseTitle}.`,
          sessions: [
            {
              title: `Introduction to ${courseTitle}: Essential Concepts & Fundamentals`,
              obj: [`Identify foundational concepts, vocabulary, and primary principles in ${courseTitle}.`, `Understand essential environment setup and baseline requirements.`],
              top: { title: `${courseTitle} Foundations`, desc: 'Core vocabulary, background, and fundamental principles.', subs: ['Essential Concepts & Vocabulary', 'Domain Background & Scope', 'Primary Tools & Working Setup', 'Foundational Rules'] },
            },
            {
              title: `Core Techniques & Fundamental Operations in ${courseTitle}`,
              obj: [`Apply primary operations and fundamental working methods.`, `Demonstrate comprehension of standard operational workflows.`],
              top: { title: 'Basic Operations & Principles', desc: 'Working methods, initial techniques, and standard procedures.', subs: ['Primary Operations', 'Standard Working Procedures', 'Execution Guidelines', 'Self-Correction Techniques'] },
            },
            {
              title: `Core Materials, Instruments & Guided Practice in ${courseTitle}`,
              obj: [`Work with primary materials, components, and standard practices.`, `Execute guided foundational exercises accurately.`],
              top: { title: 'Core Elements & Guided Practice', desc: 'Materials handling, essential components, and foundational skill building.', subs: ['Essential Materials & Components', 'Safety & Preparation Standards', 'Guided Hands-on Drills', 'Initial Quality Verification'] },
            },
            {
              title: `Problem Formulation & Exploratory Scenarios in ${courseTitle}`,
              obj: [`Formulate initial domain problems and construct structured solutions.`, `Evaluate entry-level scenarios and verify outcomes.`],
              top: { title: 'Problem Formulation', desc: 'Problem decomposition, scenario assessment, and solution planning.', subs: ['Scenario Assessment', 'Solution Outlining', 'Basic Verification Checks', 'Introductory Milestone Review'] },
            },
          ],
        },
        {
          title: `Methodologies, Techniques & Applied Workflows in ${courseTitle}`,
          desc: `Procedural methods, standard techniques, intermediate execution, and applied problem solving in ${courseTitle}.`,
          sessions: [
            {
              title: `Primary Techniques & Execution Workflows in ${courseTitle}`,
              obj: [`Execute standard techniques adhering to domain best practices.`, `Manage multi-step execution workflows systematically.`],
              top: { title: 'Execution Workflows', desc: 'Technique execution, step-by-step procedures, and standard methods.', subs: ['Step-by-Step Execution', 'Workflow Coordination', 'Accuracy Benchmarks', 'Troubleshooting Techniques'] },
            },
            {
              title: `Intermediate Methodologies & Structured Problem Solving in ${courseTitle}`,
              obj: [`Solve multi-faceted domain challenges using structured methodologies.`, `Analyze intermediate variables and adapt working procedures.`],
              top: { title: 'Intermediate Methodologies', desc: 'Complex problem decomposition and adaptive procedural techniques.', subs: ['Decomposition Strategies', 'Adaptive Procedures', 'Quality Verification Criteria', 'Intermediate Case Practice'] },
            },
            {
              title: `Tool Utilization, Platforms & Practical Realization in ${courseTitle}`,
              obj: [`Utilize specialized platforms, instruments, or software effectively.`, `Implement practical solutions meeting functional requirements.`],
              top: { title: 'Practical Tool Utilization', desc: 'Platform capabilities, tool integration, and practical realization.', subs: ['Platform Capabilities', 'Instrument Tuning & Handling', 'Practical Implementation', 'Performance Verification'] },
            },
            {
              title: `Comparative Technique Analysis & Efficiency in ${courseTitle}`,
              obj: [`Compare alternative methodologies and select optimal approaches.`, `Evaluate execution efficiency and resource utilization.`],
              top: { title: 'Comparative Analysis', desc: 'Trade-off analysis, method comparison, and efficiency optimization.', subs: ['Method Trade-off Analysis', 'Efficiency Indicators', 'Selection Heuristics', 'Applied Optimization Scenarios'] },
            },
          ],
        },
        {
          title: `Diagnostics, Quality Assurance & Standard Practice in ${courseTitle}`,
          desc: `Evaluation of techniques, performance diagnostics, quality assurance, and professional standards in ${courseTitle}.`,
          sessions: [
            {
              title: `Diagnostics, Anomaly Detection & Troubleshooting in ${courseTitle}`,
              obj: [`Isolate faults, identify anomalies, and diagnose root causes.`, `Formulate and execute corrective remediation workflows.`],
              top: { title: 'Diagnostics & Troubleshooting', desc: 'Systematic fault isolation, error detection, and remediation procedures.', subs: ['Symptom Identification', 'Root Cause Investigation', 'Remediation Procedures', 'Verification & Preventive Measures'] },
            },
            {
              title: `Quality Standards, Compliance & Peer Review in ${courseTitle}`,
              obj: [`Evaluate deliverables against professional quality standards.`, `Conduct constructive peer reviews and assess compliance.`],
              top: { title: 'Quality Assurance & Standards', desc: 'Quality criteria, professional standards, and peer review methodologies.', subs: ['Quality Criteria & Benchmarks', 'Compliance Verification', 'Formal Peer Review Protocols', 'Actionable Review Feedback'] },
            },
            {
              title: `Optimization, Refinement & Advanced Execution in ${courseTitle}`,
              obj: [`Refine techniques to achieve advanced precision and excellence.`, `Optimize workflows for repeatability and high-performance delivery.`],
              top: { title: 'Optimization & Refinement', desc: 'Advanced refinement, precision techniques, and workflow efficiency.', subs: ['Precision Enhancement', 'Workflow Streamlining', 'Repeatability Assurance', 'Advanced Practice Drills'] },
            },
          ],
        },
        {
          title: `Comprehensive Synthesis, Real-World Scenarios & Capstone in ${courseTitle}`,
          desc: `Integrated projects, complex case studies, real-world execution, and capstone presentation in ${courseTitle}.`,
          sessions: [
            {
              title: `Real-World Case Study Analysis & Resolution in ${courseTitle}`,
              obj: [`Analyze multi-dimensional real-world case studies.`, `Synthesize comprehensive cross-functional solutions.`],
              top: { title: 'Case Study Resolution', desc: 'Authentic case studies, scenario modeling, and comprehensive problem solving.', subs: ['Real-World Scenario Assessment', 'Cross-Functional Solution Design', 'Execution Feasibility Review', 'Outcome Presentation'] },
            },
            {
              title: `Integrated Capstone Project Planning & Implementation in ${courseTitle}`,
              obj: [`Plan, architect, and execute an integrated capstone project.`, `Apply end-to-end competencies developed across the semester.`],
              top: { title: 'Capstone Project Execution', desc: 'Capstone ideation, project scoping, milestones, and implementation.', subs: ['Project Scoping & Milestones', 'Integration of Core Competencies', 'Implementation Phase Delivery', 'Testing & Deliverable Finalization'] },
            },
            {
              title: `Final Portfolio Review, Demonstration & Future Directions in ${courseTitle}`,
              obj: [`Demonstrate a finalized, polished project or portfolio piece to peers.`, `Evaluate emerging trends, future directions, and ongoing professional pathways.`],
              top: { title: 'Final Demonstration & Horizons', desc: 'Portfolio demonstration, formal defense, and future developments.', subs: ['Final Deliverable Demonstration', 'Defending Design & Method Choices', 'Emerging Innovations & Trends', 'Continuous Learning Roadmap'] },
            },
          ],
        },
      ];

      return stages.map((stg, modIdx) => ({
        moduleNumber: modIdx + 1,
        title: stg.title,
        description: stg.desc,
        sessionBlueprints: stg.sessions.map((s, sIdx) => ({
          sessionNumber: modIdx === 0 ? sIdx + 1 : modIdx === 1 ? sIdx + 5 : modIdx === 2 ? sIdx + 9 : sIdx + 12,
          title: s.title,
          objectives: s.obj,
          topics: [{
            title: s.top.title,
            description: s.top.desc,
            subtopics: s.top.subs,
          }],
          cloCode: `CLO-${modIdx + 1}`,
        })),
      }));
    }
  }
}

// ---------------------------------------------------------------------------
// Practical Lab Blueprints Builder
// ---------------------------------------------------------------------------

function buildPracticalLabBlueprints(
  courseTitle: string,
  domain: SubjectDomainCategory,
  level: LearnerLevel,
  isProgramming: boolean,
  lang: string,
  tool: string | null,
  understanding?: SubjectUnderstanding
): PracticalLabBlueprint[] {
  if (domain === 'LANGUAGE_LEARNING' || /french|german|spanish|language/i.test(courseTitle)) {
    const isFrench = /french/i.test(courseTitle);
    return [
      {
        labNumber: 1,
        labTitle: isFrench ? 'French Pronunciation, Nasal Sounds & Phonetic Articulation Lab' : 'Phonetics, Vowel Articulation & Pronunciation Lab',
        difficulty: 'BEGINNER',
        practicalObjective: 'Master accurate articulation of the alphabet, vowel combinations, and nasal sounds through guided audio repetition.',
        implementationFocus: 'Phonetic drills, nasal vowel contrasts, silent final consonants, and acoustic listening comprehension.',
        exerciseFocus: ['Alphabet recitation audio drill', 'Nasal vowels [an, in, on, un] contrast', 'Silent consonants practice', 'Liaison & elision basics'],
        practicalActivities: ['Listen and repeat phonetic recordings', 'Record and compare student pronunciation', 'Transcribe spoken sound pairs'],
        expectedOutcome: 'Accurate phonetic pronunciation and audio comprehension of foundational sounds.',
      },
      {
        labNumber: 2,
        labTitle: isFrench ? 'Greetings, Salutations & Social Politeness Role-Play' : 'Greetings, Salutations & Courtesies Role-Play',
        difficulty: 'BEGINNER',
        practicalObjective: 'Execute formal and informal greetings and polite farewells in simulated social interactions.',
        implementationFocus: 'Contextual greetings, formal vous versus informal tu, and conversational courtesies.',
        exerciseFocus: ['Formal vs informal greeting dialogues', 'Time-of-day salutations', 'Polite requests (s\'il vous plaît, merci)', 'Greeting etiquette simulations'],
        practicalActivities: ['Pair practice of greeting dialogues', 'Role-play formal vs informal scenarios', 'Audio recorded greeting drills'],
        expectedOutcome: 'Fluency in formal and informal greetings and social courtesy phrases.',
      },
      {
        labNumber: 3,
        labTitle: isFrench ? 'French Cardinal Numbers 0-100, Quantities & Phone Numbers' : 'Numbers 0 to 100, Quantities & Numerical Dictation',
        difficulty: 'EASY',
        practicalObjective: 'Identify, speak, and transcribe numbers from 0 to 100 in phone numbers, prices, and quantities.',
        implementationFocus: 'Number pronunciation, special decimal groupings (70-99), and numerical audio dictation.',
        exerciseFocus: ['Digits 0 to 20 fast response', 'Compound numbers (21-69)', 'Complex numbers (70-99: soixante-dix, quatre-vingts)', 'Phone number oral exchange'],
        practicalActivities: ['Rapid numerical flashcard response', 'Listen and transcribe French phone numbers', 'Role-play price quotation dialogue'],
        expectedOutcome: 'Immediate recognition and accurate oral recitation of numbers 0 to 100.',
      },
      {
        labNumber: 4,
        labTitle: isFrench ? 'Calendar Dates, Days, Months & Birthday Exchanges' : 'Calendar Dates, Days, Months & Schedules',
        difficulty: 'EASY',
        practicalObjective: 'State and ask for calendar dates, days of the week, months, seasons, and personal birthdays.',
        implementationFocus: 'Date syntax (le + cardinal number + month), day names, and scheduling dialogues.',
        exerciseFocus: ['Reciting days of the week and months', 'Constructing full calendar dates', 'Asking partner birthdays (Quelle est la date de ton anniversaire?)', 'Event schedule planning'],
        practicalActivities: ['Fill in a blank calendar grid from audio cues', 'Pair interview on birthdays and holidays', 'State weekly schedules aloud'],
        expectedOutcome: 'Confident construction and comprehension of calendar dates and schedule information.',
      },
      {
        labNumber: 5,
        labTitle: isFrench ? 'Noun Gender Identification & Definite/Indefinite Article Lab' : 'Noun Gender & Article Agreement Lab',
        difficulty: 'EASY',
        practicalObjective: 'Classify vocabulary nouns into masculine and feminine genders and apply corresponding articles correctly.',
        implementationFocus: 'Grammatical gender patterns, le/la/l\'/les, un/une/des, and plural noun endings.',
        exerciseFocus: ['Noun sorting by gender suffix', 'Article assignment drills', 'Plural transformation (-s, -x)', 'Sentence completion with correct articles'],
        practicalActivities: ['Sort classroom object nouns into masculine/feminine columns', 'Rapid-fire article identification drill', 'Write short sentences using definite/indefinite pairs'],
        expectedOutcome: 'Accurate assignment of definite and indefinite articles to common nouns.',
      },
      {
        labNumber: 6,
        labTitle: isFrench ? 'Conjugation Lab: Être (To Be) & Avoir (To Have) in Context' : 'Auxiliary Verbs Conjugation & Application Lab',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Conjugate être and avoir in present indicative and construct accurate sentences describing states, identity, and age.',
        implementationFocus: 'Subject pronouns, irregular present tense paradigms, and contrasting identity vs possession.',
        exerciseFocus: ['Full paradigm oral recitation (être & avoir)', 'Describing age with avoir (J\'ai 20 ans)', 'Describing mood and origin with être', 'Sentence transformation drills'],
        practicalActivities: ['Complete conjugation charts under timed drill', 'Pair interview on age, profession, and nationality', 'Error detection in faulty verb sentences'],
        expectedOutcome: 'Flawless recall and contextual application of être and avoir conjugations.',
      },
      {
        labNumber: 7,
        labTitle: isFrench ? 'Regular -ER Verb Conjugations & Daily Activities Dialogue' : 'Regular Action Verbs & Daily Routine Drills',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Apply first-group regular -ER verb conjugations to describe daily actions, likes, and dislikes.',
        implementationFocus: 'Stem-ending rule (-e, -es, -e, -ons, -ez, -ent) and common activity verbs.',
        exerciseFocus: ['Conjugation of parler, habiter, aimer, regarder', 'Expressing preferences (aimer, adorer, détester)', 'Describing daily routines', 'Subject pronoun agreement'],
        practicalActivities: ['Write 5 sentences about daily actions using -ER verbs', 'Pair exchange discussing likes and hobbies', 'Fill-in-the-blank verb drills with immediate feedback'],
        expectedOutcome: 'Ability to conjugate regular action verbs and discuss everyday activities.',
      },
      {
        labNumber: 8,
        labTitle: isFrench ? 'Sentence Negation (Ne... Pas) & Question Formulation Lab' : 'Negation Syntax & Inquiries Practice Lab',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Transform affirmative statements into negative sentences (ne... pas) and formulate questions using intonation and est-ce que.',
        implementationFocus: 'Negation syntax sandwich, article changes (un/une -> de), and question structures.',
        exerciseFocus: ['Converting affirmative to negative sentences', 'Indefinite article reduction to "de/d\'" in negation', 'Est-ce que question formation', 'Inversion & intonation inquiries'],
        practicalActivities: ['Negate 10 declarative statements', 'Conduct a short yes/no interview with partner', 'Audio recording of question-answer pairs'],
        expectedOutcome: 'Consistent mastery of negation rules and natural question formation.',
      },
      {
        labNumber: 9,
        labTitle: isFrench ? 'French Café & Restaurant Simulation: Ordering & Paying' : 'Café & Restaurant Ordering Role-Play Simulation',
        difficulty: 'ADVANCED',
        practicalObjective: 'Simulate a complete dining experience: greeting the server, ordering food/beverages, and requesting the bill.',
        implementationFocus: 'Polite request syntax (je voudrais), food vocabulary, partitive articles (du, de la), and payment etiquette.',
        exerciseFocus: ['Menu reading and comprehension', 'Ordering food items with partitive articles', 'Asking price and requesting the bill (L\'addition)', 'Handling dining role-play scenarios'],
        practicalActivities: ['Full role-play as patron and server with authentic French menu', 'Audio recording of ordering interaction', 'Price calculation and bill settlement simulation'],
        expectedOutcome: 'Autonomous competence in ordering food and conducting dining transactions in French.',
      },
      {
        labNumber: 10,
        labTitle: isFrench ? 'Comprehensive Conversational Exchange & Immersion Showcase' : 'Comprehensive Situational Dialogue Showcase',
        difficulty: 'ADVANCED',
        practicalObjective: 'Synthesize semester learning into a continuous 3-5 minute pair conversation covering identity, family, activities, and dining.',
        implementationFocus: 'Fluency, pronunciation accuracy, grammatical coherence, and spontaneous conversational response.',
        exerciseFocus: ['Multi-turn situational dialogue', 'Integration of vocabulary, numbers, and verbs', 'Pronunciation and accent evaluation', 'Peer review and self-critique'],
        practicalActivities: ['Perform 3-5 minute recorded conversational showcase with partner', 'Transcribe partner dialogue and self-correct errors', 'Submit final spoken audio portfolio'],
        expectedOutcome: 'A complete, fluent beginner-level conversational presentation demonstrating functional communicative competence.',
      },
    ];
  }

  if (domain === 'ARTS_MEDIA' || /photography/i.test(courseTitle)) {
    return [
      {
        labNumber: 1,
        labTitle: 'Camera Controls, Sensor Ergonomics & Shooting Mode Calibration',
        difficulty: 'BEGINNER',
        practicalObjective: 'Inspect camera anatomy, customize function buttons, configure RAW shooting mode, and navigate manual menu options.',
        implementationFocus: 'Camera ergonomics, mode dial (M, Av/A, Tv/S), RAW capture format, and base ISO configuration.',
        exerciseFocus: ['Camera button mapping', 'Mode dial navigation', 'RAW vs JPEG configuration', 'Diopter & viewfinder adjustment'],
        practicalActivities: ['Map custom function buttons on camera body', 'Configure RAW image capture format in camera settings', 'Capture test baseline frames in Manual mode'],
        expectedOutcome: 'Proficiency in physical camera controls and configured RAW capture environment.',
      },
      {
        labNumber: 2,
        labTitle: 'Aperture Mastery: Depth of Field & Bokeh Studio Study',
        difficulty: 'EASY',
        practicalObjective: 'Capture an identical subject sequence across the full f-stop range (f/1.8 to f/22) to document depth of field and sharpness.',
        implementationFocus: 'Aperture diaphragm, depth of field isolation, background blur (bokeh), and lens sweet spot.',
        exerciseFocus: ['Subject isolation at f/1.8 - f/2.8', 'Group sharpness at f/5.6 - f/8', 'Deep depth of field at f/16', 'Diffraction evaluation at f/22'],
        practicalActivities: ['Photograph a linear subject series at every whole f-stop', 'Measure depth of field in millimeters on test chart', 'Inspect 100% crop center and corner sharpness'],
        expectedOutcome: 'Comprehensive depth of field comparison series documenting optical characteristics of aperture.',
      },
      {
        labNumber: 3,
        labTitle: 'Shutter Dynamics: Freezing High-Speed Action & Intentional Motion Blur',
        difficulty: 'EASY',
        practicalObjective: 'Calibrate shutter speeds from 1/2000s down to 1/2s to freeze fast motion and execute controlled panning motion blur.',
        implementationFocus: 'Focal plane shutter speeds, handholding limits (reciprocal rule), and tracking moving subjects.',
        exerciseFocus: ['Freezing running water at 1/2000s', 'Vehicle panning motion blur at 1/30s', 'Reciprocal focal length camera shake check', 'Tripod-mounted long exposure testing'],
        practicalActivities: ['Capture water droplets frozen in mid-air', 'Execute 10 panning frames tracking a moving cyclist', 'Compare handheld vs tripod stability at slow shutter speeds'],
        expectedOutcome: 'Demonstrated mastery over shutter speed dynamics for motion freezing and creative blur.',
      },
      {
        labNumber: 4,
        labTitle: 'ISO Sensitivity, Sensor Gain & Noise Floor Analysis',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Construct an ISO bracket series from base ISO 100 to ISO 12800 in low light to evaluate noise floor and dynamic range.',
        implementationFocus: 'Analog sensor gain, luminance and chrominance noise, and shadow recovery latitude.',
        exerciseFocus: ['Base ISO 100 baseline exposure', 'High ISO 6400 shadow noise test', 'Luminance vs color noise inspection', 'Exposure compensation in low light'],
        practicalActivities: ['Capture stepped ISO exposures of a standardized color chart', 'Analyze shadow noise artifacts at 200% magnification', 'Evaluate usable high-ISO ceiling for camera model'],
        expectedOutcome: 'An empirical noise profile chart determining acceptable ISO limits for production shooting.',
      },
      {
        labNumber: 5,
        labTitle: 'Optical Focal Lengths & Perspective Compression Field Study',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Compare perspective distortion and spatial compression using wide-angle (24mm), normal (50mm), and telephoto (135mm) lenses.',
        implementationFocus: 'Focal lengths, field of view, perspective distortion, and optical background compression.',
        exerciseFocus: ['Wide-angle perspective exaggeration', 'Normal 50mm human eye FOV', 'Telephoto background compression', 'Dolly-zoom perspective comparison'],
        practicalActivities: ['Frame a portrait subject identically at 24mm, 50mm, and 135mm', 'Analyze facial feature distortion across focal lengths', 'Document background inclusion versus isolation'],
        expectedOutcome: 'Side-by-side visual analysis illustrating optical perspective differences across focal lengths.',
      },
      {
        labNumber: 6,
        labTitle: 'Autofocus Calibration: Single-Point, Tracking & Eye-AF Testing',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Configure and test autofocus modes (AF-S, AF-C, 3D Tracking, Eye-AF) on static and erratic moving targets.',
        implementationFocus: 'Phase detection AF points, continuous tracking sensitivity, eye/face detection, and manual focus peaking.',
        exerciseFocus: ['Single-point AF pinpoint accuracy', 'Continuous AF tracking moving subject', 'Eye-AF lock in shallow DOF portraiture', 'Manual focus peaking verification'],
        practicalActivities: ['Execute continuous burst focus test on approaching subject', 'Test Eye-AF accuracy with subject moving behind obstacles', 'Verify manual focus accuracy using magnified live view'],
        expectedOutcome: 'Consistent high in-focus yield across challenging moving subject shooting scenarios.',
      },
      {
        labNumber: 7,
        labTitle: 'Compositional Geometry: Rule of Thirds, Leading Lines & Symmetry',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Execute a dedicated compositional assignment applying the rule of thirds, leading lines, negative space, and framing.',
        implementationFocus: 'Frame geometry, visual balance, perspective angles, and architectural leading lines.',
        exerciseFocus: ['Rule of thirds grid alignment', 'Leading line diagonal paths', 'Architectural symmetry & reflection', 'Negative space minimalism'],
        practicalActivities: ['Capture 5 distinct scenes each exemplifying a specific compositional rule', 'Critique balance and visual weight in viewfinder', 'Produce alternative compositions of a single static scene'],
        expectedOutcome: 'A five-part photographic composition series demonstrating deliberate visual structuring.',
      },
      {
        labNumber: 8,
        labTitle: 'Natural Light Shaping: Scrims, Reflectors & Fill Modification',
        difficulty: 'ADVANCED',
        practicalObjective: 'Manipulate harsh midday sun and soft golden hour light using 5-in-1 reflectors, diffusers, and bounce panels.',
        implementationFocus: 'Direct vs diffused sunlight, shadow fill ratios, catchlight placement, and backlighting.',
        exerciseFocus: ['Scrim diffusion of direct harsh sunlight', 'Silver vs gold reflector fill testing', 'Backlit rim light with reflector fill', 'Catchlights in subject\'s eyes'],
        practicalActivities: ['Set up outdoor portrait using translucent diffuser overhead', 'Fill deep facial shadows using white bounce card', 'Capture golden hour backlit portraits with rim light'],
        expectedOutcome: 'Professional portrait set demonstrating controlled lighting ratios using manual light modifiers.',
      },
      {
        labNumber: 9,
        labTitle: 'Digital Darkroom: RAW File Development & Color Grading Workflow',
        difficulty: 'ADVANCED',
        practicalObjective: 'Import, color correct, and non-destructively process uncompressed RAW captures in professional darkroom software.',
        implementationFocus: 'Histogram evaluation, highlight/shadow recovery, white balance calibration, and parametric tone curves.',
        exerciseFocus: ['Histogram clipping correction', 'White balance eyedropper calibration', 'Tone curve contrast shaping', 'Selective radial and gradient masking'],
        practicalActivities: ['Import 10 RAW exposures into editing catalog', 'Correct exposure, highlights, and shadows on high-contrast scenes', 'Apply HSL color adjustments and output sharpen for print'],
        expectedOutcome: 'A non-destructively developed master image series with documented editing steps.',
      },
      {
        labNumber: 10,
        labTitle: 'Final Photographic Portfolio Curation & Print Exhibition Master',
        difficulty: 'ADVANCED',
        practicalObjective: 'Curate, sequence, color manage, and export an 8-image cohesive photographic portfolio for exhibition printing.',
        implementationFocus: 'Series narrative, color space management (AdobeRGB vs sRGB), print sharpening, and formal critique defense.',
        exerciseFocus: ['Portfolio thematic coherence', 'Color profile embedding and soft proofing', 'Export resolution and DPI for large format print', 'Peer critique defense presentation'],
        practicalActivities: ['Select and sequence top 8 images from semester work', 'Soft-proof images against printer ICC profile', 'Mount prints and defend artistic decisions during formal class critique'],
        expectedOutcome: 'A cohesive, professional 8-print exhibition portfolio deliverable with artist statement.',
      },
    ];
  }

  // Programming practical labs routed by language
  if (isProgramming && domain === 'PROGRAMMING_FUNDAMENTALS') {
    const isJava = /java\b/i.test(lang) || (/java\b/i.test(courseTitle) && !/javascript/i.test(courseTitle));
    const isPython = /python/i.test(lang) || /python/i.test(courseTitle);
    const isC = /\bc\b/i.test(lang) || /\bc\b/i.test(courseTitle) || /c programming/i.test(courseTitle);

    if (isJava) {
      return buildJavaPracticalLabs();
    }
    if (isPython) {
      return buildPythonPracticalLabs();
    }
    if (isC) {
      return buildCPracticalLabs();
    }
    return buildGenericProgrammingPracticalLabs(lang || 'Programming');
  }

  if (domain === 'SYSTEMS_NETWORKING') {
    return [
      {
        labNumber: 1,
        labTitle: 'Network Interface Configuration & Connectivity Diagnostics',
        difficulty: 'BEGINNER',
        practicalObjective: 'Inspect local network interface parameters, verify connectivity, and analyze MAC/IP address bindings.',
        implementationFocus: 'Command-line network diagnostics, IP configuration utilities, and ICMP connectivity verification.',
        exerciseFocus: [
          'Display interface IP, MAC address, gateway and DNS using ipconfig / ifconfig',
          'Verify default gateway connectivity using ping',
          'Trace routing hops using traceroute / tracert',
          'Inspect local ARP cache using arp -a',
        ],
        practicalActivities: [
          'Execute CLI diagnostic utilities on host system',
          'Record round-trip times (RTT) and identify packet loss metrics',
          'Document network interface architecture and default gateway address',
        ],
        expectedOutcome: 'Accurate documentation of host network parameters and connectivity baselines.',
      },
      {
        labNumber: 2,
        labTitle: 'Wireshark Protocol Analyzer Setup & Ethernet Frame Analysis',
        difficulty: 'EASY',
        practicalObjective: 'Capture live network traffic using Wireshark and decode Ethernet II frame structure and MAC addressing.',
        implementationFocus: 'Packet capture filters, protocol decoding, Ethernet header inspection, and broadcast frame identification.',
        exerciseFocus: [
          'Configure Wireshark capture interface and capture filter',
          'Inspect Ethernet II frame: Destination MAC, Source MAC, EtherType',
          'Differentiate unicast, multicast, and broadcast frames in packet logs',
          'Analyze Address Resolution Protocol (ARP) request and reply frames',
        ],
        practicalActivities: [
          'Start packet capture on active interface and trigger ping traffic',
          'Filter capture using eth.type == 0x0806 (ARP) and eth.addr',
          'Examine 48-bit hex MAC addresses and decode OUI vendor prefix',
        ],
        expectedOutcome: 'Deconstructed Ethernet frame captures demonstrating data link layer encapsulation.',
      },
      {
        labNumber: 3,
        labTitle: 'IPv4 Subnetting Calculations & Addressing Schemes',
        difficulty: 'EASY',
        practicalObjective: 'Design and implement hierarchical IPv4 subnet schemes for multi-department networks using CIDR notation.',
        implementationFocus: 'Binary subnet mask calculations, network address, broadcast address, and host range determination.',
        exerciseFocus: [
          'Subnet a Class C /24 network into 4 equal subnets (/26)',
          'Calculate network address, first host, last host, and broadcast address',
          'Design VLSM scheme for networks requiring 60, 25, and 12 hosts',
          'Assign valid static IP addresses to virtual hosts and verify routing',
        ],
        practicalActivities: [
          'Perform manual binary subnet math and verify with CIDR calculators',
          'Map address ranges to department topology diagrams',
          'Configure static IP addresses and verify subnet separation',
        ],
        expectedOutcome: 'Completed VLSM subnet design tables with zero overlapping address allocations.',
      },
      {
        labNumber: 4,
        labTitle: 'Router Configuration & Static Routing Simulation',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Configure router interfaces and establish static routes between different IP subnets using network simulators.',
        implementationFocus: 'Router CLI configuration, interface IP assignment, static routing tables, and default gateway routing.',
        exerciseFocus: [
          'Build two-router three-network topology in simulation software',
          'Configure router interface IP addresses and bring links up (no shutdown)',
          'Add static route entries: ip route <dest-network> <mask> <next-hop>',
          'Verify end-to-end ping across routers and trace packet hops',
        ],
        practicalActivities: [
          'Connect simulated routers, switches, and client workstations',
          'Execute interface configuration commands in router privileged mode',
          'Inspect routing table using show ip route and verify gateway of last resort',
        ],
        expectedOutcome: 'Operational multi-router topology with successful inter-subnet communication.',
      },
      {
        labNumber: 5,
        labTitle: 'Dynamic Routing Protocol Configuration (RIP & OSPF)',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Configure dynamic routing protocols (RIPv2 and single-area OSPF) and observe automated route convergence.',
        implementationFocus: 'Dynamic routing configuration, network statement declarations, neighbor adjacency, and convergence time.',
        exerciseFocus: [
          'Configure RIPv2 with version 2 and no auto-summary on simulated routers',
          'Configure OSPF Area 0 with process ID and wildcard masks',
          'Inspect OSPF neighbor table and link-state database (LSDB)',
          'Simulate link failure and observe dynamic path recalculation',
        ],
        practicalActivities: [
          'Enable OSPF on router interfaces and verify adjacency formation',
          'Inspect routing table updates using show ip protocols and show ip route ospf',
          'Disable a primary link and capture routing protocol update packets',
        ],
        expectedOutcome: 'Self-healing dynamic routing topology with automated convergence upon link failure.',
      },
      {
        labNumber: 6,
        labTitle: 'Wireshark TCP 3-Way Handshake & Flow Control Analysis',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Capture and analyze the TCP connection lifecycle, sequence numbers, acknowledgements, and sliding-window flow control.',
        implementationFocus: 'TCP header flags (SYN, ACK, FIN), relative vs raw sequence numbers, window size scaling, and retransmissions.',
        exerciseFocus: [
          'Capture TCP connection establishment to an HTTP server (SYN, SYN-ACK, ACK)',
          'Trace sequence and acknowledgement number incrementation during data transfer',
          'Analyze connection termination exchange (FIN-ACK handshake)',
          'Inspect TCP window size advertised in packet headers',
        ],
        practicalActivities: [
          'Trigger web request and filter Wireshark capture with tcp.flags.syn == 1',
          'Plot TCP sequence numbers over time using Wireshark IO graphs',
          'Identify packet retransmissions and calculate round-trip time (RTT)',
        ],
        expectedOutcome: 'Verified TCP state transition sequence and sliding window dynamics.',
      },
      {
        labNumber: 7,
        labTitle: 'DNS Query Hierarchy & Packet Inspection',
        difficulty: 'INTERMEDIATE',
        practicalObjective: 'Trace Domain Name System (DNS) query resolution and inspect DNS packet structures across standard record types.',
        implementationFocus: 'DNS query/response flags, recursive resolution, nslookup/dig utilities, and DNS cache behavior.',
        exerciseFocus: [
          'Query A, AAAA, MX, and CNAME records using nslookup / dig',
          'Capture UDP port 53 DNS queries and replies in Wireshark',
          'Analyze DNS header flags: Query/Response, Authoritative, Recursion Desired',
          'Clear local DNS cache (ipconfig /flushdns) and observe fresh query latency',
        ],
        practicalActivities: [
          'Execute targeted DNS lookups for university and public domains',
          'Inspect query transaction ID, question section, and answer resource records',
          'Observe TTL countdown values in repeated DNS responses',
        ],
        expectedOutcome: 'Deconstructed DNS query-response packets and record mappings.',
      },
      {
        labNumber: 8,
        labTitle: 'HTTP/HTTPS Web Traffic & TLS Handshake Inspection',
        difficulty: 'ADVANCED',
        practicalObjective: 'Analyze unencrypted HTTP traffic and secure HTTPS TLS cryptographic session establishment.',
        implementationFocus: 'HTTP request methods (GET, POST), status codes, HTTP headers, TLS Client Hello, Server Hello, and certificates.',
        exerciseFocus: [
          'Capture unencrypted HTTP traffic and inspect plain-text headers and payload',
          'Capture HTTPS session and locate TLS 1.3 Client Hello and Server Hello',
          'Inspect server X.509 digital certificate details and cipher suite negotiation',
          'Verify application data encryption preventing plain-text inspection',
        ],
        practicalActivities: [
          'Generate HTTP web requests and filter capture using http',
          'Generate HTTPS traffic and filter using tls.handshake.type',
          'Analyze cryptographic cipher suites agreed upon by client and server',
        ],
        expectedOutcome: 'Comparative analysis of plain-text HTTP vulnerabilities versus TLS encryption.',
      },
      {
        labNumber: 9,
        labTitle: 'DHCP Protocol Operations & NAT Configuration',
        difficulty: 'ADVANCED',
        practicalObjective: 'Capture the DHCP 4-step DORA process and configure Network Address Translation (NAT/PAT) on a router.',
        implementationFocus: 'DHCP Discover, Offer, Request, Acknowledge messages, UDP ports 67/68, NAT overload (PAT), and translation tables.',
        exerciseFocus: [
          'Capture DHCP DORA exchange when client obtains dynamic IP lease',
          'Inspect DHCP options: Subnet Mask, Default Router, Domain Name Server',
          'Configure Dynamic NAT with Overload (PAT) on router gateway',
          'Verify inside local to inside global translation using show ip nat translations',
        ],
        practicalActivities: [
          'Release and renew host IP (ipconfig /release && ipconfig /renew) during capture',
          'Inspect bootstrap protocol (BOOTP/DHCP) packet headers and transaction IDs',
          'Configure NAT pool, access-list, and IP nat inside/outside interfaces',
        ],
        expectedOutcome: 'Operational DHCP automatic addressing and verified NAT translation tables.',
      },
      {
        labNumber: 10,
        labTitle: 'Network Troubleshooting & Firewall ACL Implementation',
        difficulty: 'ADVANCED',
        practicalObjective: 'Implement standard and extended Access Control Lists (ACLs) to enforce security policies and isolate network faults.',
        implementationFocus: 'Standard and extended ACL syntax, inbound/outbound packet filtering, and systematic network troubleshooting.',
        exerciseFocus: [
          'Configure extended ACL blocking Telnet (port 23) while permitting SSH (port 22)',
          'Configure ACL permitting HTTP traffic only from specific management subnet',
          'Test and verify packet denial using ping and telnet connection attempts',
          'Diagnose and resolve intentional multi-layer network configuration faults',
        ],
        practicalActivities: [
          'Write and apply ACL rule statements to router interface',
          'Verify ACL hit counters using show access-lists',
          'Execute systematic troubleshooting checklist to locate IP, mask, and routing faults',
        ],
        expectedOutcome: 'Secure network perimeter with verified firewall filtering and fault resolution.',
      },
    ];
  }

  // Fallback for general computing / other domains
  return [
    {
      labNumber: 1,
      labTitle: `Lab 1: Environment Setup & Baseline Configuration for ${courseTitle}`,
      difficulty: 'BEGINNER',
      practicalObjective: `Configure the development or experimental environment, verify toolchains, and execute baseline operations in ${courseTitle}.`,
      implementationFocus: 'Toolchain setup, runtime parameters, configuration files, and baseline verification.',
      exerciseFocus: ['Toolchain installation', 'Environment validation', 'Initial execution test'],
      practicalActivities: [
        'Set up required runtime and tools',
        'Verify version and configuration status',
        'Execute baseline test scenario',
      ],
      expectedOutcome: 'Verified operational environment ready for domain exercises.',
    },
    {
      labNumber: 2,
      labTitle: `Lab 2: Fundamental Operations & Parameter Inspection in ${courseTitle}`,
      difficulty: 'EASY',
      practicalObjective: `Execute fundamental domain tasks, configure operational parameters, and observe outputs in ${courseTitle}.`,
      implementationFocus: 'Operational commands, parameter adjustment, and data recording.',
      exerciseFocus: ['Basic operations', 'Input data handling', 'Output verification'],
      practicalActivities: [
        'Run operational procedures with standard inputs',
        'Inspect and log parameter states',
        'Verify expected output values',
      ],
      expectedOutcome: 'Correct execution of core domain operations with logged results.',
    },
    {
      labNumber: 3,
      labTitle: `Lab 3: Procedural Workflows and Method Implementation in ${courseTitle}`,
      difficulty: 'EASY',
      practicalObjective: `Implement structured domain procedures and validate compliance with operational standards in ${courseTitle}.`,
      implementationFocus: 'Multi-step procedures, validation criteria, and error prevention.',
      exerciseFocus: ['Procedural sequence', 'Constraint validation', 'Intermediate data capture'],
      practicalActivities: [
        'Follow structured multi-step workflow',
        'Check constraint satisfaction at each stage',
        'Document workflow outputs',
      ],
      expectedOutcome: 'Adherence to domain procedures with validated intermediate outputs.',
    },
    {
      labNumber: 4,
      labTitle: `Lab 4: Component Integration & Task Automation in ${courseTitle}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: `Integrate multiple operational components and automate routine execution tasks in ${courseTitle}.`,
      implementationFocus: 'Component linkage, automated scripting, and pipeline integration.',
      exerciseFocus: ['Component integration', 'Scripted automation', 'Batch task execution'],
      practicalActivities: [
        'Connect modular components together',
        'Script automated execution sequences',
        'Validate pipeline throughput and consistency',
      ],
      expectedOutcome: 'Integrated multi-component task execution with minimal manual overhead.',
    },
    {
      labNumber: 5,
      labTitle: `Lab 5: Data Analysis, Logging & State Verification in ${courseTitle}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: `Capture operational telemetry, analyze execution logs, and verify system state invariants in ${courseTitle}.`,
      implementationFocus: 'Telemetry logging, state analysis, anomaly detection, and verification.',
      exerciseFocus: ['Telemetry extraction', 'Log parsing', 'Invariant checking'],
      practicalActivities: [
        'Capture execution logs under diverse load conditions',
        'Parse log metrics and identify operational anomalies',
        'Verify system invariants remain valid',
      ],
      expectedOutcome: 'Comprehensive telemetry logs and verified operational states.',
    },
    {
      labNumber: 6,
      labTitle: `Lab 6: Performance Tuning & Resource Optimization in ${courseTitle}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: `Measure performance metrics, profile execution bottlenecks, and apply tuning adjustments in ${courseTitle}.`,
      implementationFocus: 'Profiling tools, latency/throughput measurement, and parameter optimization.',
      exerciseFocus: ['Performance profiling', 'Bottleneck identification', 'Optimization application'],
      practicalActivities: [
        'Profile system under baseline workload',
        'Apply configuration tuning adjustments',
        'Measure and document performance improvements',
      ],
      expectedOutcome: 'Measurable optimization of execution speed or resource utilization.',
    },
    {
      labNumber: 7,
      labTitle: `Lab 7: Error Recovery & Fault-Tolerance Testing in ${courseTitle}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: `Introduce controlled faults, test error recovery paths, and verify resilient operation in ${courseTitle}.`,
      implementationFocus: 'Fault injection, error handling, defensive verification, and graceful recovery.',
      exerciseFocus: ['Fault injection', 'Recovery verification', 'Data preservation check'],
      practicalActivities: [
        'Inject simulated error conditions and corrupted inputs',
        'Observe error capture and recovery routines',
        'Confirm system returns to clean state without data corruption',
      ],
      expectedOutcome: 'Verified fault recovery behavior preserving data integrity.',
    },
    {
      labNumber: 8,
      labTitle: `Lab 8: Security Controls & Access Policies in ${courseTitle}`,
      difficulty: 'ADVANCED',
      practicalObjective: `Configure security permissions, enforce access policies, and validate defensive controls in ${courseTitle}.`,
      implementationFocus: 'Access control lists, policy configuration, authentication checks, and vulnerability prevention.',
      exerciseFocus: ['Permission configuration', 'Unauthorized access tests', 'Audit trail verification'],
      practicalActivities: [
        'Apply principle of least privilege access rules',
        'Simulate unauthorized access attempts and verify blocking',
        'Review audit log trails for security compliance',
      ],
      expectedOutcome: 'Hardened security configuration with documented compliance checks.',
    },
    {
      labNumber: 9,
      labTitle: `Lab 9: Advanced Diagnostics & Troubleshooting in ${courseTitle}`,
      difficulty: 'ADVANCED',
      practicalObjective: `Diagnose complex multi-factor issues, trace root causes, and apply permanent remediations in ${courseTitle}.`,
      implementationFocus: 'Root-cause analysis, diagnostic isolation, patch application, and regression testing.',
      exerciseFocus: ['Complex issue diagnosis', 'Root cause isolation', 'Remediation verification'],
      practicalActivities: [
        'Investigate intermittent or multi-component failure scenario',
        'Isolate root cause through systematic elimination',
        'Deploy fix and execute regression tests',
      ],
      expectedOutcome: 'Documented root cause analysis and verified remediation.',
    },
    {
      labNumber: 10,
      labTitle: `Lab 10: Capstone Project Implementation & Demonstration in ${courseTitle}`,
      difficulty: 'ADVANCED',
      practicalObjective: `Design, implement, test, and demonstrate an end-to-end applied capstone project in ${courseTitle}.`,
      implementationFocus: 'Full project lifecycle: specification, implementation, testing, documentation, and demonstration.',
      exerciseFocus: ['Complete project implementation', 'End-to-end verification', 'Project demonstration'],
      practicalActivities: [
        'Integrate all semester concepts into a cohesive solution',
        'Execute comprehensive acceptance verification test cases',
        'Document and present final project deliverables',
      ],
      expectedOutcome: 'A complete, working, well-documented capstone project deliverable.',
    },
  ];
}
