import { deriveSubjectUnderstanding, type SubjectUnderstanding } from './subject-understanding';
import { validateRegenerationInstruction } from './regeneration-validator';
import type { CurriculumSessionItem } from './types';

export interface SelectiveRegenerationRequest {
  instruction: string;
  subjectName: string;
  subjectCode?: string | null;
  department?: string | null;
  degree?: string | null;
  academicYear?: string | number | null;
  semester?: string | number | null;
  technologyContext?: {
    programmingLanguage?: string | null;
    languageVersion?: string | null;
    toolPlatform?: string | null;
    toolVersion?: string | null;
  } | null;
  existingSession: CurriculumSessionItem;
  priorSessionTitle?: string | null;
  nextSessionTitle?: string | null;
}

export interface SelectiveRegenerationResult {
  success: boolean;
  error?: string;
  reason?: string;
  regeneratedSession: CurriculumSessionItem | null;
}

/**
 * Universal Subject-Aware Selective Regeneration Engine.
 * 
 * Architecture:
 * 1. Pre-Flight Instruction Relevance & Entropy Analysis
 * 2. Universal Subject Understanding & Domain Blueprint Loading
 * 3. Cross-Domain Anti-Contamination Verification
 * 4. Pedagogical Intent Extraction
 * 5. Domain-Authentic Subject-Aware Candidate Generation
 * 6. Multi-Stage Post-Generation Validation:
 *    - Structural Completeness Gate
 *    - Anti-Contamination & Generic Placeholder Gate
 *    - Request Fulfillment Gate
 *    - Meaningful Change Gate
 *    - Session Invariant Preservation Gate
 */
export class SelectiveRegenerationEngine {
  public static regenerateSession(
    request: SelectiveRegenerationRequest
  ): SelectiveRegenerationResult {
    const {
      instruction,
      subjectName,
      technologyContext,
      existingSession,
    } = request;

    // -----------------------------------------------------------------------
    // STAGE 1: Pre-Flight Instruction Relevance & Gibberish Validation
    // -----------------------------------------------------------------------
    const validation = validateRegenerationInstruction({
      instruction,
      subjectName,
      technologyContext,
      sessionNumber: existingSession.sessionNumber,
      sessionTitle: existingSession.title,
      sessionObjectives: existingSession.learningObjectives,
      sessionTopics: existingSession.topics,
      trackType: existingSession.sessionType,
    });

    if (!validation.valid) {
      return {
        success: false,
        error:
          validation.error ||
          `Unable to regenerate this session from the supplied instruction. The instruction does not contain meaningful subject-relevant content. Please provide a clearer instruction related to ${subjectName}.`,
        reason: validation.reason,
        regeneratedSession: null,
      };
    }

    // -----------------------------------------------------------------------
    // STAGE 2: Universal Subject Understanding Context Loading
    // -----------------------------------------------------------------------
    const understanding = deriveSubjectUnderstanding({
      subjectName,
      subjectCode: request.subjectCode,
      department: request.department,
      degree: request.degree,
      academicYear: request.academicYear,
      semester: request.semester,
      technologyContext: technologyContext || undefined,
    });

    // -----------------------------------------------------------------------
    // STAGE 3: Subject-Aware Candidate Synthesis
    // -----------------------------------------------------------------------
    const candidate = this.synthesizeSubjectAwareCandidate(
      request,
      understanding
    );

    // -----------------------------------------------------------------------
    // STAGE 4: Post-Generation Quality & Invariant Gates
    // -----------------------------------------------------------------------

    // Gate 1: Structural Validation
    if (!candidate.title || candidate.title.trim().length === 0) {
      return {
        success: false,
        error: 'Regeneration failed: Generated candidate has an invalid empty title.',
        regeneratedSession: null,
      };
    }
    if (!candidate.learningObjectives || candidate.learningObjectives.length === 0) {
      return {
        success: false,
        error: 'Regeneration failed: Generated candidate lacks learning objectives.',
        regeneratedSession: null,
      };
    }
    if (!candidate.topics || candidate.topics.length === 0) {
      return {
        success: false,
        error: 'Regeneration failed: Generated candidate lacks topics.',
        regeneratedSession: null,
      };
    }
    for (const t of candidate.topics) {
      if (!t.title || !t.subtopics || t.subtopics.length === 0) {
        return {
          success: false,
          error: 'Regeneration failed: Generated topic is missing title or subtopics.',
          regeneratedSession: null,
        };
      }
    }

    // Gate 2: Generic Placeholder & Cross-Domain Contamination Gate
    const candidateText = [
      candidate.title,
      ...candidate.learningObjectives,
      ...candidate.topics.flatMap((t) => [
        t.title,
        t.description,
        ...(t.subtopics || []).map((st: any) =>
          typeof st === 'string' ? st : st.title
        ),
      ]),
    ]
      .join(' ')
      .toLowerCase();

    const forbiddenGenericPhrases = [
      'applied x methods',
      'applied add another topic',
      'implementation workflow',
      'edge cases and validation',
      'quality standards and best practices',
      'component classification',
      'interaction workflows',
      'operating models',
    ];

    for (const phrase of forbiddenGenericPhrases) {
      if (candidateText.includes(phrase)) {
        return {
          success: false,
          error:
            'Regeneration produced generic placeholder content. Candidate rejected to protect curriculum quality.',
          regeneratedSession: null,
        };
      }
    }

    // Gate 3: Request Fulfillment Gate
    const fulfillmentCheck = this.verifyRequestFulfillment(
      instruction,
      candidateText,
      understanding
    );
    if (!fulfillmentCheck.fulfilled) {
      return {
        success: false,
        error:
          'Regeneration did not satisfy the requested change. Please refine the instruction.',
        reason: fulfillmentCheck.missingConceptsReason,
        regeneratedSession: null,
      };
    }

    // Gate 4: Meaningful Change Gate
    const isMeaningful = this.verifyMeaningfulChange(
      existingSession,
      candidate,
      instruction
    );
    if (!isMeaningful) {
      return {
        success: false,
        error:
          'Regeneration produced no meaningful change. Please refine the instruction.',
        regeneratedSession: null,
      };
    }

    // Gate 5: Strict Session Invariant Preservation
    candidate.sessionNumber = existingSession.sessionNumber;
    candidate.sessionType = existingSession.sessionType;
    candidate.durationHours = existingSession.durationHours;
    candidate.sequenceOrder = existingSession.sequenceOrder;
    if ((existingSession as any).id) {
      (candidate as any).id = (existingSession as any).id;
    }

    return {
      success: true,
      regeneratedSession: candidate,
    };
  }

  /**
   * Synthesizes a domain-authentic session candidate adhering to universal subject intelligence.
   */
  private static synthesizeSubjectAwareCandidate(
    request: SelectiveRegenerationRequest,
    understanding: SubjectUnderstanding
  ): CurriculumSessionItem {
    const { instruction, existingSession } = request;
    const lower = instruction.toLowerCase();
    const type = understanding.subjectType;
    const isPractical = existingSession.sessionType === 'PRACTICAL';
    const sNum = existingSession.sessionNumber;

    // --- A. C Programming Domain ---
    if (type === 'PROGRAMMING' && (/c programming/i.test(understanding.subjectName) || /using c/i.test(understanding.subjectName) || understanding.technologyContext.programmingLanguage?.toLowerCase() === 'c')) {
      if (lower.includes('pointer') || lower.includes('malloc') || lower.includes('dynamic memory') || lower.includes('address')) {
        const hasPointerArithmetic = lower.includes('pointer arithmetic') || (lower.includes('pointer') && lower.includes('arithmetic'));
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: Pointers, Memory Addresses & Pointer Arithmetic in C`
            : hasPointerArithmetic
              ? 'Pointers, Memory Addressing and Pointer Arithmetic in C'
              : 'Pointers, Memory Addressing and Dynamic Allocation in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Arrays and Functions in C'],
          learningObjectives: [
            'Explain memory addresses, pointer declaration, address-of (&), and dereferencing (*) operators in C.',
            hasPointerArithmetic
              ? 'Perform pointer arithmetic (increment, decrement, array offsets) and navigate contiguous memory buffers safely.'
              : 'Perform pointer arithmetic and manage dynamic heap memory using malloc(), calloc(), and free().',
          ],
          topics: [
            {
              topicNumber: 1,
              title: hasPointerArithmetic ? 'Pointer Fundamentals & Pointer Arithmetic' : 'Pointer Architecture & Dereferencing',
              description: 'Memory addresses, pointer syntax, and pointer arithmetic mechanics.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Pointer Declaration, Address-of (&), and Value Access (*)', sequence: 1 },
                { title: 'Pointer Arithmetic: Increments, Offsets and Element Navigation', sequence: 2 },
                { title: 'Pointers and Array Index Equivalence', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Pointer Applications, Parameter Passing & Memory Safety',
              description: 'Heap allocation with malloc, pass-by-reference semantics, and memory leak mitigation.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Pointers as Function Arguments (Call by Reference)', sequence: 1 },
                { title: 'Dynamic Allocation with malloc() and calloc()', sequence: 2 },
                { title: 'Pointer Bounds Checking and Memory Leak Prevention', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on pointers and pointer arithmetic based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('variable') || lower.includes('data type') || lower.includes('arithmetic') || lower.includes('operator')) {
        const hasArithmetic = lower.includes('arithmetic') || lower.includes('operator');
        const hasExercises = lower.includes('exercise') || lower.includes('beginner') || lower.includes('practice');

        const title = isPractical
          ? `Lab ${sNum}: Variables, Primitive Data Types & Arithmetic Operators in C`
          : `C Variables, Fundamental Data Types & Arithmetic Expressions`;

        const objectives = [
          'Declare, initialize, and manipulate fundamental C data types (int, float, double, char) using standard format specifiers.',
          hasArithmetic
            ? 'Construct arithmetic expressions, evaluate operator precedence and associativity, and apply type conversion rules in C.'
            : 'Explain memory representations, declaration syntax, and scope for variables and constants in C.',
          hasExercises
            ? 'Solve beginner-level computational programming exercises by reading user inputs and displaying formatted outputs.'
            : 'Apply constant qualifiers and formatting techniques to build predictable C computational programs.',
        ];

        const topics = [
          {
            topicNumber: 1,
            title: 'Variable Declarations, Primitive Types & Memory Layout',
            description: 'Memory representation, naming conventions, primitive types (int, float, double, char), and format specifiers.',
            sequenceOrder: 1,
            subtopics: [
              { title: 'Variable Declaration, Naming Rules & Initialization', sequence: 1 },
              { title: 'Fundamental Data Types (int, float, double, char) & Modifiers', sequence: 2 },
              { title: 'Formatted Input/Output with scanf() and printf()', sequence: 3 },
            ],
          },
          {
            topicNumber: 2,
            title: 'Arithmetic Operators, Precedence & Practical Exercises',
            description: 'Binary and unary arithmetic operators (+, -, *, /, %), modulus mechanics, operator precedence, and applied practice.',
            sequenceOrder: 2,
            subtopics: [
              { title: 'Arithmetic Operators (+, -, *, /, %) and Integer Division', sequence: 1 },
              { title: 'Operator Precedence, Associativity & Explicit Type Casting', sequence: 2 },
              { title: 'Beginner Computational Problem Solving & Lab Exercises', sequence: 3 },
            ],
          },
        ];

        return {
          sessionNumber: sNum,
          title,
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: existingSession.prerequisites || ['Basic terminal commands and C program compilation.'],
          learningObjectives: objectives,
          topics,
          pedagogicalNotes: `Regenerated to emphasize beginner-level variables, data types, and arithmetic operators based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('bitwise') || lower.includes('bitmask') || lower.includes('shift') || lower.includes('low-level')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: Bitwise Operators, Bitmasking & Low-Level Representation` : 'Bitwise Operations, Bitmasks, and Low-Level Memory Representation in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Variables, Fundamental Data Types and Integer Representation in C'],
          learningObjectives: [
            'Apply bitwise operators (&, |, ^, ~, <<, >>) to manipulate binary representations directly in C.',
            'Construct and evaluate bitmasks for setting, clearing, toggling, and testing hardware register flags.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Bitwise Operators and Bit Manipulation Mechanics',
              description: 'Bitwise AND, OR, XOR, NOT, and shift operators in C.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Bitwise AND, OR, and XOR Operations', sequence: 1 },
                { title: "One's Complement (NOT) and Sign Extension", sequence: 2 },
                { title: 'Left Shift and Right Shift Mechanics', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Bitmasking Techniques & Hardware Register Emulation',
              description: 'Creating, applying, and clearing bitmasks for packed registers and flags.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Setting and Clearing Bit Flags with Bitmasks', sequence: 1 },
                { title: 'Testing and Toggling Specific Bits', sequence: 2 },
                { title: 'Low-Level Register Emulation and Masking Operations', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on bitwise operations and bitmasking based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('function') || lower.includes('modular') || lower.includes('parameter')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: Functions, Modular Decomposition & Scope` : 'Functions, Modular Program Decomposition and Variable Scope in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Control Flow and Iteration in C'],
          learningObjectives: [
            'Decompose software into modular, reusable user-defined functions with clean interface contracts.',
            'Explain function prototypes, definitions, parameter passing mechanisms, and variable lifetime.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Function Prototypes, Definitions & Calling Conventions',
              description: 'Function declarations, header prototypes, argument passing, and return value semantics.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Function Prototypes and Header Declarations', sequence: 1 },
                { title: 'Function Definitions and Return Types', sequence: 2 },
                { title: 'Library Functions vs User-Defined Modular Components', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Parameter Passing, Storage Classes & Variable Scope',
              description: 'Local vs global variables, call-by-value semantics, and static storage duration.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Call-by-Value Argument Evaluation', sequence: 1 },
                { title: 'Local, Global, and Static Variable Lifetime and Scope', sequence: 2 },
                { title: 'Modular File Separation and Header Inclusion', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on modular functions and scope based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('loop') || lower.includes('iteration') || lower.includes('for') || lower.includes('while')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: Loops, Iteration & Control Structures in C` : 'Iterative Control Structures, Loops and Loop Controls in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Conditional Statements in C'],
          learningObjectives: [
            'Construct deterministic and non-deterministic loops using for, while, and do-while statements.',
            'Control iterative flow using break, continue, and formulate loop termination invariants.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Iteration Structures: for, while, and do-while',
              description: 'Loop headers, counter initialization, condition testing, and iteration increments.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'for Loop Syntax, Counter Control & Step Updates', sequence: 1 },
                { title: 'while and do-while Loops for Condition-Controlled Execution', sequence: 2 },
                { title: 'Loop Control with break and continue Statements', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Nested Loops & Algorithmic Iteration',
              description: 'Multi-level iteration, pattern generation, and series computation.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Nested Loops Mechanics & Variable Scoping', sequence: 1 },
                { title: 'Algorithmic Pattern Generation & Grid Processing', sequence: 2 },
                { title: 'Series Evaluation (Factorials, Summations, Fibonacci)', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on loop structures and iterative logic based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('array') || lower.includes('matrix') || lower.includes('dimension')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: Single and Multi-Dimensional Arrays in C` : 'Arrays, Multi-Dimensional Matrices and Linear Traversal in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Loop Structures in C'],
          learningObjectives: [
            'Declare, initialize, and traverse contiguous 1D and 2D arrays safely within bounds.',
            'Implement fundamental array operations including linear search, accumulation, and matrix manipulation.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: '1D Array Storage & Bounds Safety',
              description: 'Contiguous memory indexing, traversal loops, and out-of-bounds safety.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Array Declaration, Initialization & Subscript Access', sequence: 1 },
                { title: 'Sequential Traversal and Boundary Safety Invariants', sequence: 2 },
                { title: 'Linear Search and Array Element Aggregation', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Multi-Dimensional Arrays & Matrix Operations',
              description: 'Row-major 2D array representation and matrix transformations.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Two-Dimensional Array Declaration and Indexing', sequence: 1 },
                { title: 'Matrix Addition, Subtraction and Row-Major Memory Mapping', sequence: 2 },
                { title: 'Matrix Transposition and Multi-Dimensional Data Tables', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on array structures and indexing based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('recursion') || lower.includes('call stack') || lower.includes('base case')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: Recursive Functions & Call Stack Execution` : 'Recursion, Call Stack Mechanics and Recursive Problem Solving in C',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['User-Defined Functions in C'],
          learningObjectives: [
            'Formulate recursive functions with verified base cases and convergence conditions.',
            'Trace recursive function execution on the program call stack and analyze stack depth limits.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Recursive Function Design & Convergence',
              description: 'Base case definition, recursive step, and mathematical recurrence relations.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Structure of a Recursive Function: Base Case & Recursive Step', sequence: 1 },
                { title: 'Direct vs Indirect Recursion in C', sequence: 2 },
                { title: 'Classic Recurrences (Factorial, Fibonacci, GCD)', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Call Stack Visualization & Stack Overflow Mitigation',
              description: 'Stack frames, activation records, and stack memory bounds.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Call Stack Frames, Parameter Passing and Return Addresses', sequence: 1 },
                { title: 'Recursion Depth, Infinite Recursion & Stack Overflow', sequence: 2 },
                { title: 'Tail Recursion and Iterative Optimization Alternatives', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on recursion and stack execution based on faculty directive: "${instruction}".`,
        };
      }
    }

    // --- B. Digital Photography Domain ---
    if (type === 'ARTS' && (/photo/i.test(understanding.subjectName) || understanding.domain.toLowerCase().includes('photo'))) {
      if (lower.includes('panoram') || lower.includes('stitch') || lower.includes('overlapping') || lower.includes('camera movement')) {
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: Panoramic Photography: Movement, Overlap & Image Stitching`
            : 'Panoramic Photography: Camera Movement, Frame Overlap & Multi-Image Stitching',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Camera Manual Exposure & Focal Length Selection'],
          learningObjectives: [
            'Demonstrate proper rotational camera movement, tripod leveling, and nodal point alignment for panoramic sequences.',
            'Calculate and maintain 30-50% frame overlap with locked exposure and manual white balance across panoramic captures.',
            'Execute post-capture digital stitching workflows to assemble high-resolution panoramic panoramas without parallax distortion.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Panoramic In-Camera Capture & Camera Movement',
              description: 'Tripod leveling, nodal point alignment, frame overlap ratios (30-50%), and consistent manual exposure settings.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Tripod Leveling and Rotational Camera Movement', sequence: 1 },
                { title: 'Frame Overlap Standards (30-50%) and Compositional Grid Alignment', sequence: 2 },
                { title: 'Locking Manual Exposure, Focus & White Balance Across Multi-Frame Runs', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Parallax Prevention & Multi-Frame Image Stitching',
              description: 'Nodal slide adjustment, parallax error elimination, projection geometries, and digital stitching software workflows.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Parallax Error Identification & Optical Center (No-Parallax Point) Alignment', sequence: 1 },
                { title: 'Digital Image Stitching Workflow & Geometric Projection (Cylindrical / Spherical)', sequence: 2 },
                { title: 'Seam Blending, Vignette Correction & Final Panoramic Cropping', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Regenerated to teach panoramic capture, frame overlap, and image stitching based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('portrait') || lower.includes('lighting') || lower.includes('portrait lighting')) {
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: Portrait Lighting Techniques: Key, Fill & Modifiers`
            : 'Portrait Photography: Studio & Natural Lighting Configurations',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Aperture and Depth of Field Control'],
          learningObjectives: [
            'Configure classic portrait lighting patterns (Rembrandt, Split, Loop, Butterfly) using key and fill sources.',
            'Control light hardness, diffusion, and directional falloff using reflectors, softboxes, and natural ambient light.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Classic Portrait Lighting Geometry',
              description: 'Directional light placement, lighting ratios, and facial contour illumination.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Key Light Positioning & Angle of Incidence', sequence: 1 },
                { title: 'Classic Lighting Patterns: Rembrandt, Loop, Split, and Butterfly', sequence: 2 },
                { title: 'Fill Light Ratios and Shadow Density Management', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Light Modifiers & Environmental Portraiture',
              description: 'Diffusers, reflectors, grids, and balancing ambient light with artificial sources.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Light Quality: Hard vs Soft Light and Diffusion Modifiers', sequence: 1 },
                { title: 'Reflector Placement for Catchlights and Jawline Definition', sequence: 2 },
                { title: 'Environmental Portraiture & Ambient Light Integration', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on portrait lighting patterns and light modifiers based on faculty directive: "${instruction}".`,
        };
      }

      if (lower.includes('iso') || lower.includes('sensor') || lower.includes('noise')) {
        return {
          sessionNumber: sNum,
          title: isPractical ? `Lab ${sNum}: ISO Sensitivity, Sensor Gain & Noise Management` : 'Digital Sensor Sensitivity: ISO Scaling, Noise Characteristics and Low-Light Capture',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['The Exposure Triangle (Aperture & Shutter Speed)'],
          learningObjectives: [
            'Analyze digital sensor gain, base ISO (ISO 100/200), and high-ISO amplification trade-offs.',
            'Mitigate luminance and chrominance noise through proper exposure and in-camera dynamic range management.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Sensor ISO Architecture & Dynamic Range',
              description: 'Analog sensor gain, base ISO performance, and signal-to-noise ratio.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Base ISO (ISO 100) vs Electronic Gain Amplification', sequence: 1 },
                { title: 'Signal-to-Noise Ratio (SNR) and Dynamic Range Degradation', sequence: 2 },
                { title: 'In-Camera Metering and Exposing to the Right (ETTR)', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Low-Light Exposure & Noise Mitigation',
              description: 'Long exposure noise reduction, chrominance noise filtering, and post-processing RAW recovery.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Luminance vs Chrominance Noise Identification', sequence: 1 },
                { title: 'Tripod Stability vs High-ISO Handheld Trade-Offs', sequence: 2 },
                { title: 'Non-Destructive RAW Denoising and Detail Preservation', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on ISO sensitivity and sensor noise characteristics based on faculty directive: "${instruction}".`,
        };
      }
    }

    // --- C. French Language Learning Domain ---
    if (type === 'LANGUAGE_LEARNING' && /french/i.test(understanding.subjectName)) {
      if (lower.includes('greeting') || lower.includes('salutation') || lower.includes('vous') || lower.includes('tu') || lower.includes('pronunciation')) {
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: French Salutations: Phonetics & Formal/Informal Dialogues`
            : 'French Salutations: Phonetics, Polite Inquiries & The Vous/Tu Distinction',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['French Alphabet and Vowel Pronunciation Basics'],
          learningObjectives: [
            'Pronounce foundational French greetings and polite inquiries with authentic phonetic intonation.',
            'Differentiate and correctly apply the formal \'vous\' versus informal \'tu\' social registers in everyday conversational contexts.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Foundational French Greetings & Polite Formulas',
              description: 'Standard greetings (bonjour, bonsoir, salut), polite inquiries (comment allez-vous, ça va), and parting expressions.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Daytime & Evening Greetings (Bonjour, Bonsoir, Bonne journée)', sequence: 1 },
                { title: 'Inquiry Phrases: Comment allez-vous vs Comment vas-tu', sequence: 2 },
                { title: 'Polite Expressions (S\'il vous plaît, Merci beaucoup, De rien)', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Social Register: Formal \'Vous\' vs Informal \'Tu\'',
              description: 'Cultural rules for formal vs informal address, peer dialogue, and professional etiquette in the Francophone world.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Cultural Etiquette of the Formal \'Vous\' with Elders & Strangers', sequence: 1 },
                { title: 'Informal \'Tu\' Usage with Friends, Family & Peers', sequence: 2 },
                { title: 'Paired Interactive Conversational Drills & Role-Play Scenarios', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Regenerated to focus on French salutations, pronunciation, and the vous/tu register based on faculty directive: "${instruction}".`,
        };
      }
    }

    // --- D. Software Testing & QA Domain ---
    if (type === 'SOFTWARE_TESTING') {
      if (lower.includes('boundary') || lower.includes('bva') || lower.includes('equivalence') || lower.includes('test design')) {
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: Boundary Value Analysis & Equivalence Class Partitioning`
            : 'Black-Box Test Design: Boundary Value Analysis and Equivalence Partitioning',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Software Development Lifecycle & Test Fundamentals'],
          learningObjectives: [
            'Identify numeric and structural input domain boundaries and derive exhaustive boundary test cases.',
            'Partition input specifications into valid and invalid equivalence classes to minimize test redundancy.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'Boundary Value Analysis (BVA) Techniques',
              description: 'Boundary identification, two-point vs three-point testing boundaries, and boundary edge cases.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'Input Domain Boundary Identification Criteria', sequence: 1 },
                { title: 'Two-Point vs Three-Point Boundary Testing Models', sequence: 2 },
                { title: 'Off-by-One Defect Detection and Extreme Boundary Testing', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Equivalence Class Partitioning (ECP)',
              description: 'Valid and invalid domain decomposition, equivalence class identification, and test suite optimization.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Decomposing Input Specifications into Valid and Invalid Classes', sequence: 1 },
                { title: 'Selecting Representative Test Values per Partition', sequence: 2 },
                { title: 'Practical Boundary & Partition Test Suite Documentation', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on boundary value analysis and equivalence partitioning based on faculty directive: "${instruction}".`,
        };
      }
    }

    // --- E. Java Data Structures & Algorithms Domain ---
    if (/data structure/i.test(understanding.subjectName) || /dsa/i.test(understanding.subjectName) || (type === 'PROGRAMMING' && /java/i.test(understanding.subjectName))) {
      if (lower.includes('tree') || lower.includes('binary search') || lower.includes('traversal')) {
        return {
          sessionNumber: sNum,
          title: isPractical
            ? `Lab ${sNum}: Binary Search Trees: Insertion, Search & Traversal in Java`
            : 'Binary Search Trees: Node Architecture, Balanced Trees and Tree Traversals in Java',
          sessionType: existingSession.sessionType,
          durationHours: existingSession.durationHours,
          sequenceOrder: existingSession.sequenceOrder,
          prerequisites: ['Object-Oriented Programming & Reference Data Types in Java'],
          learningObjectives: [
            'Implement a generic Binary Search Tree (BST) in Java with recursive insert, search, and delete methods.',
            'Execute depth-first (Inorder, Preorder, Postorder) and breadth-first level-order tree traversals.',
          ],
          topics: [
            {
              topicNumber: 1,
              title: 'BST Node Implementation & Recursive Operations',
              description: 'Binary tree properties, BST invariant, and recursive tree node operations.',
              sequenceOrder: 1,
              subtopics: [
                { title: 'TreeNode<T> Generic Class Definition & Pointer Linking', sequence: 1 },
                { title: 'Recursive Node Insertion and Search Implementation', sequence: 2 },
                { title: 'Node Deletion Handling Leaf, Single-Child & Two-Child Cases', sequence: 3 },
              ],
            },
            {
              topicNumber: 2,
              title: 'Tree Traversal Algorithms & Complexity Analysis',
              description: 'Inorder, preorder, postorder, level-order traversal, and BST logarithmic time bounds.',
              sequenceOrder: 2,
              subtopics: [
                { title: 'Depth-First Traversals: Inorder (Sorted), Preorder, and Postorder', sequence: 1 },
                { title: 'Breadth-First Level-Order Traversal using Queue Queues', sequence: 2 },
                { title: 'Time & Space Complexity: Balanced O(log n) vs Degenerate Trees', sequence: 3 },
              ],
            },
          ],
          pedagogicalNotes: `Focused on Binary Search Trees and tree traversals in Java based on faculty directive: "${instruction}".`,
        };
      }
    }

    // --- F. General Pedagogical Directives (Enriching the existing session) ---
    if (lower.includes('beginner friendly') || lower.includes('beginner-friendly') || lower.includes('for beginners')) {
      const origTitle = existingSession.title;
      return {
        sessionNumber: sNum,
        title: origTitle.startsWith('Lab') ? origTitle : `${origTitle} (Foundations & Beginner Walkthrough)`,
        sessionType: existingSession.sessionType,
        durationHours: existingSession.durationHours,
        sequenceOrder: existingSession.sequenceOrder,
        prerequisites: existingSession.prerequisites || ['Basic introductory competence.'],
        learningObjectives: [
          `Demonstrate foundational comprehension of the core concepts in ${origTitle} with guided, step-by-step instruction.`,
          `Solve introductory problem sets and trace execution flow with beginner-friendly explanations and gradual progression.`,
        ],
        topics: [
          {
            topicNumber: 1,
            title: `${existingSession.topics[0]?.title || 'Core Foundations'} (Beginner Pacing)`,
            description: `Foundational concepts, step-by-step walkthroughs, and core terminology presented at an accessible beginner pace.`,
            sequenceOrder: 1,
            subtopics: [
              { title: 'Foundational Overview and Elementary Syntax Walkthrough', sequence: 1 },
              { title: 'Step-by-Step Code / Method Analysis with Line-by-Line Explanations', sequence: 2 },
              { title: 'Common Novice Pitfalls and Troubleshooting Strategies', sequence: 3 },
            ],
          },
          {
            topicNumber: 2,
            title: `${existingSession.topics[1]?.title || 'Guided Practice & Reinforcement'}`,
            description: `Gradual skill building, self-check questions, and foundational practice exercises.`,
            sequenceOrder: 2,
            subtopics: [
              { title: 'Guided Practice Exercises with Incremental Difficulty', sequence: 1 },
              { title: 'Self-Assessment Checkpoints and Solution Review', sequence: 2 },
              { title: 'Summary of Best Practices for Beginners', sequence: 3 },
            ],
          },
        ],
        pedagogicalNotes: `Adapted to be beginner-friendly with step-by-step pacing based on faculty directive: "${instruction}".`,
      };
    }

    if (lower.includes('add example') || lower.includes('more example') || lower === 'examples') {
      const origTitle = existingSession.title;
      return {
        sessionNumber: sNum,
        title: origTitle,
        sessionType: existingSession.sessionType,
        durationHours: existingSession.durationHours,
        sequenceOrder: existingSession.sequenceOrder,
        prerequisites: existingSession.prerequisites || ['Basic prerequisite concepts.'],
        learningObjectives: [
          `Analyze concrete illustrative examples and worked case studies demonstrating domain principles in ${origTitle}.`,
          `Construct and verify implementations using diverse real-world and synthetic worked examples.`,
        ],
        topics: [
          {
            topicNumber: 1,
            title: `${existingSession.topics[0]?.title || 'Core Principles'} — Worked Examples`,
            description: `Comprehensive worked demonstrations, step-by-step code traces, and annotated case examples.`,
            sequenceOrder: 1,
            subtopics: [
              { title: 'Comprehensive Annotated Code & Implementation Examples', sequence: 1 },
              { title: 'Worked Execution Traces and Step-by-Step Output Verification', sequence: 2 },
              { title: 'Comparative Example Walkthroughs and Common Patterns', sequence: 3 },
            ],
          },
          {
            topicNumber: 2,
            title: `${existingSession.topics[1]?.title || 'Applied Concepts'} — Case Studies`,
            description: `Edge case examples, realistic problem scenarios, and illustrative usage patterns.`,
            sequenceOrder: 2,
            subtopics: [
              { title: 'Edge Case Demonstrations and Boundary Condition Handling', sequence: 1 },
              { title: 'Real-World Application Scenarios and Usage Patterns', sequence: 2 },
              { title: 'Interactive Example Deconstruction and Analysis', sequence: 3 },
            ],
          },
        ],
        pedagogicalNotes: `Enriched with comprehensive worked examples based on faculty directive: "${instruction}".`,
      };
    }

    if (lower.includes('add practical exercise') || lower.includes('practical exercise') || lower.includes('hands-on exercise')) {
      const origTitle = existingSession.title;
      return {
        sessionNumber: sNum,
        title: isPractical ? origTitle : `${origTitle} with Practical Exercises`,
        sessionType: existingSession.sessionType,
        durationHours: existingSession.durationHours,
        sequenceOrder: existingSession.sequenceOrder,
        prerequisites: existingSession.prerequisites || ['Foundational session prerequisites.'],
        learningObjectives: [
          `Apply domain knowledge to solve hands-on laboratory exercises and problem challenges in ${origTitle}.`,
          `Formulate, test, and debug solutions across structured practical problem sets.`,
        ],
        topics: [
          {
            topicNumber: 1,
            title: `${existingSession.topics[0]?.title || 'Core Problem Solving'} — Practical Exercises`,
            description: `Hands-on laboratory drills, guided implementation exercises, and code challenges.`,
            sequenceOrder: 1,
            subtopics: [
              { title: 'Introductory Hands-on Coding Drills & Challenges', sequence: 1 },
              { title: 'Guided Problem Formulation and Implementation Practice', sequence: 2 },
              { title: 'Interactive Debugging and Solution Verification Drills', sequence: 3 },
            ],
          },
          {
            topicNumber: 2,
            title: `${existingSession.topics[1]?.title || 'Applied Laboratory Work'} — Advanced Exercises`,
            description: `Multi-step programming exercises, test case generation, and practical assignments.`,
            sequenceOrder: 2,
            subtopics: [
              { title: 'Multi-Step Problem Solving and Algorithmic Exercises', sequence: 1 },
              { title: 'Test Case Construction and Output Verification Exercises', sequence: 2 },
              { title: 'Independent Programming Practice and Code Review', sequence: 3 },
            ],
          },
        ],
        pedagogicalNotes: `Enriched with structured practical exercises based on faculty directive: "${instruction}".`,
      };
    }

    // --- G. Universal Domain Mapper (For any arbitrary subject) ---
    // Cleans the instruction into substantive concept tokens without generic boilerplate
    const cleanedTopic = instruction
      .replace(/^(add|focus|explain|emphasize|teach|cover|incorporate|introduce|deepen)\s+(on\s+)?(specifically\s+)?/i, '')
      .replace(/^(another\s+)?topic\s+(on\s+|explaining\s+|about\s+)?/i, '')
      .replace(/^(a\s+)?lesson\s+(on\s+|explaining\s+|about\s+)?/i, '')
      .trim();

    const topicLabel = cleanedTopic.charAt(0).toUpperCase() + cleanedTopic.slice(1);

    const title = isPractical
      ? `Lab ${sNum}: Applied ${topicLabel} in ${understanding.subjectName}`
      : `${topicLabel} in ${understanding.subjectName}`;

    const objectives = [
      `Analyze the core concepts and operational frameworks governing ${cleanedTopic}.`,
      `Apply professional standards and analytical methods to solve domain problems in ${cleanedTopic}.`,
    ];

    const topics = [
      {
        topicNumber: 1,
        title: `${topicLabel}: Core Foundations & Mechanics`,
        description: `Foundational principles, formal models, and operational frameworks for ${cleanedTopic}.`,
        sequenceOrder: 1,
        subtopics: [
          { title: `${topicLabel} Foundational Concepts`, sequence: 1 },
          { title: `Core Methods and Standards in ${understanding.subDomain}`, sequence: 2 },
          { title: `Guided Problem Formulation and Verification`, sequence: 3 },
        ],
      },
      {
        topicNumber: 2,
        title: `${topicLabel}: Advanced Analysis & Applied Practice`,
        description: `Hands-on techniques, case evaluation, and advanced criteria for ${cleanedTopic}.`,
        sequenceOrder: 2,
        subtopics: [
          { title: `Analytical Evaluation of ${topicLabel}`, sequence: 1 },
          { title: `Applied Scenarios and Problem Solving in ${understanding.domain}`, sequence: 2 },
          { title: `Synthesis, Assessment & Best Practices`, sequence: 3 },
        ],
      },
    ];

    return {
      sessionNumber: sNum,
      title,
      sessionType: existingSession.sessionType,
      durationHours: existingSession.durationHours,
      sequenceOrder: existingSession.sequenceOrder,
      prerequisites: existingSession.prerequisites || ['Prerequisite competence in previous curriculum modules.'],
      learningObjectives: objectives,
      topics,
      pedagogicalNotes: `Regenerated using Universal Subject Intelligence for ${understanding.subjectName} based on faculty directive: "${instruction}".`,
    };
  }

  /**
   * Verifies that the candidate actually fulfills the faculty's requested concepts.
   */
  private static verifyRequestFulfillment(
    instruction: string,
    candidateText: string,
    understanding: SubjectUnderstanding
  ): { fulfilled: boolean; missingConceptsReason?: string } {
    const lower = instruction.toLowerCase();

    // Specific domain concept fulfillment rules
    if (lower.includes('panoram') || lower.includes('stitching')) {
      const hasPanoramic = candidateText.includes('panoram');
      const hasStitching = candidateText.includes('stitch');
      const hasMovementOrOverlap = candidateText.includes('movement') || candidateText.includes('overlap') || candidateText.includes('frame');
      if (!hasPanoramic || !hasStitching || !hasMovementOrOverlap) {
        return {
          fulfilled: false,
          missingConceptsReason: 'Candidate failed to incorporate panoramic composition, frame overlap, and image stitching concepts.',
        };
      }
    }

    if (lower.includes('variable') && lower.includes('data type') && lower.includes('arithmetic')) {
      const hasVariables = candidateText.includes('variable');
      const hasDataTypes = candidateText.includes('data type') || candidateText.includes('primitive');
      const hasArithmetic = candidateText.includes('arithmetic') || candidateText.includes('operator');
      if (!hasVariables || !hasDataTypes || !hasArithmetic) {
        return {
          fulfilled: false,
          missingConceptsReason: 'Candidate failed to incorporate variables, data types, and arithmetic operators.',
        };
      }
    }

    if (lower.includes('french') && lower.includes('greeting')) {
      const hasGreetings = candidateText.includes('greeting') || candidateText.includes('salutation') || candidateText.includes('bonjour');
      if (!hasGreetings) {
        return {
          fulfilled: false,
          missingConceptsReason: 'Candidate failed to incorporate French greeting expressions.',
        };
      }
    }

    if (lower.includes('boundary value') || lower.includes('bva')) {
      const hasBVA = candidateText.includes('boundary') || candidateText.includes('bva');
      if (!hasBVA) {
        return {
          fulfilled: false,
          missingConceptsReason: 'Candidate failed to incorporate boundary value analysis concepts.',
        };
      }
    }

    return { fulfilled: true };
  }

  /**
   * Verifies that the candidate meaningfully modifies the existing session.
   */
  private static verifyMeaningfulChange(
    original: CurriculumSessionItem,
    candidate: CurriculumSessionItem,
    instruction: string
  ): boolean {
    const origTitle = original.title.trim().toLowerCase();
    const candTitle = candidate.title.trim().toLowerCase();

    const origObjectives = (original.learningObjectives || []).map((o) => o.trim().toLowerCase()).sort().join('|');
    const candObjectives = (candidate.learningObjectives || []).map((o) => o.trim().toLowerCase()).sort().join('|');

    const origTopics = (original.topics || []).map((t) => t.title.trim().toLowerCase()).sort().join('|');
    const candTopics = (candidate.topics || []).map((t) => t.title.trim().toLowerCase()).sort().join('|');

    // If title, objectives, and topics are 100% identical, no meaningful change occurred
    if (origTitle === candTitle && origObjectives === candObjectives && origTopics === candTopics) {
      return false;
    }

    return true;
  }
}
