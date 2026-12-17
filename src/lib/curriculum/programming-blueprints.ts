/**
 * Programming Domain Blueprints
 *
 * Subject-aware curriculum and practical lab blueprints for programming languages.
 * Completely isolates Java, Python, C, and other programming languages,
 * preventing cross-contamination (e.g. C pointers or C file streams leaking into Java).
 */

import type { LearnerLevel, PracticalLabBlueprint } from './domain-analyzer';

export interface SessionBlueprint {
  sessionNumber: number;
  title: string;
  objectives: string[];
  topics: {
    title: string;
    description: string;
    subtopics: string[];
  }[];
  cloCode: string;
}

export interface ModuleBlueprint {
  moduleNumber: number;
  title: string;
  description: string;
  sessionBlueprints: SessionBlueprint[];
}

// ============================================================================
// 1. JAVA BLUEPRINTS (0% C Contamination)
// ============================================================================

export function buildJavaTheoryModules(_level: LearnerLevel): ModuleBlueprint[] {
  return [
    {
      moduleNumber: 1,
      title: 'Foundations of Java Programming, JVM & Language Basics',
      description: 'Computational problem solving, Java platform architecture (JVM, JRE, JDK), program structure, primitive types, type casting, operators, and formatted console I/O in Java.',
      sessionBlueprints: [
        {
          sessionNumber: 1,
          title: 'Introduction to Programming and Java Platform Architecture',
          objectives: [
            'Understand computational problem-solving, algorithms, flowcharts, and pseudocode.',
            'Examine Java platform architecture (JVM, JRE, JDK), platform independence, and bytecode lifecycle.',
          ],
          topics: [
            {
              title: 'Problem-Solving & Java Architecture',
              description: 'Algorithm formulation, flowcharts, Java platform overview, and bytecode compilation.',
              subtopics: ['What is Programming', 'Algorithms and Flowcharts', 'JVM, JRE and JDK Ecosystem', 'Bytecode & Platform Independence'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 2,
          title: 'Java Development Environment, Tools & Class Structure',
          objectives: [
            'Configure JDK development tools and examine source file structure in Java.',
            'Explain main() method signature, javac compilation, and java runtime execution.',
          ],
          topics: [
            {
              title: 'Program Anatomy & Compilation',
              description: 'Java class anatomy, public static void main signature, and compilation lifecycle.',
              subtopics: ['Java Class Structure', 'The main() Entry Point Signature', 'Compilation with javac & Execution with java', 'Writing First Java Program'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 3,
          title: 'Variables, Primitive Types and Type Casting in Java',
          objectives: [
            'Declare, initialize, and utilize primitive data types in Java memory.',
            'Apply implicit widening and explicit narrowing type casting accurately.',
          ],
          topics: [
            {
              title: 'Data Types & Variables',
              description: 'Primitive data types (byte, short, int, long, float, double, char, boolean), scope, and constants.',
              subtopics: ['Primitive Data Types in Java', 'Variable Declarations and Scope', 'Widening vs Narrowing Casting', 'Constants and final Keyword'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 4,
          title: 'Java Operators, Expressions and Formatted Console I/O',
          objectives: [
            'Execute user input using java.util.Scanner and formatted output with System.out.println() and System.out.format().',
            'Evaluate expressions using arithmetic, relational, logical, assignment, and bitwise operators in Java.',
          ],
          topics: [
            {
              title: 'Console I/O & Java Operators',
              description: 'Scanner console input, System.out formatted print streams, and operator precedence.',
              subtopics: ['Scanner User Input Operations', 'System.out.format Specifiers', 'Arithmetic and Relational Operators', 'Logical Operators and Precedence in Java'],
            },
          ],
          cloCode: 'CLO-2',
        },
      ],
    },
    {
      moduleNumber: 2,
      title: 'Control Flow Structures, Methods & Modularity in Java',
      description: 'Conditional decision branching, multi-way selection, iterative loops, modular methods, pass-by-value semantics, and method overloading.',
      sessionBlueprints: [
        {
          sessionNumber: 5,
          title: 'Decision Making and Conditional Branching in Java',
          objectives: [
            'Construct conditional branching logic using if, if-else, and nested else-if structures.',
            'Implement multi-way selection using Java switch statements and modern switch expressions.',
          ],
          topics: [
            {
              title: 'Conditional Branching',
              description: 'Decision making constructs, condition evaluation, and switch syntax in Java.',
              subtopics: ['Simple if and if-else Logic', 'Nested if and else-if Ladders', 'Switch Statements and Switch Expressions', 'Ternary Conditional Operator'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 6,
          title: 'Iterative Loops and Loop Control in Java',
          objectives: [
            'Develop repetitive execution routines using while, for, and do-while loops in Java.',
            'Control loop iterations using break, continue, and analyze loop termination invariants.',
          ],
          topics: [
            {
              title: 'Iterative Loops',
              description: 'Entry-controlled and exit-controlled loops, iteration variables, and jump statements.',
              subtopics: ['while Loop Constructs', 'for Loop Syntax and Iteration', 'do-while Exit-Controlled Loops', 'break and continue Statements'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 7,
          title: 'Problem Solving and Algorithmic Pattern Logic in Java',
          objectives: [
            'Formulate iterative algorithms for mathematical series and nested loop grid patterns.',
            'Trace Java code systematically with dry runs to detect and resolve logical errors.',
          ],
          topics: [
            {
              title: 'Nested Loops & Problem Patterns',
              description: 'Multi-level iteration, pattern printing, mathematical series calculations, and code tracing.',
              subtopics: ['Nested Loops in Java', 'Number and Star Grid Patterns', 'Factorial, Prime and Fibonacci Calculations', 'Code Tracing and Dry Runs'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 8,
          title: 'Modular Methods, Parameter Passing and Method Overloading',
          objectives: [
            'Decompose programs into modular, reusable user-defined Java methods.',
            'Explain pass-by-value semantics, method signatures, return types, and method overloading.',
          ],
          topics: [
            {
              title: 'Methods & Modularity',
              description: 'Method declaration, pass-by-value semantics in Java, overloading, and scope.',
              subtopics: ['Method Declarations and Signatures', 'Pass-by-Value Semantics in Java', 'Method Overloading Techniques', 'Return Statements and Method Scope'],
            },
          ],
          cloCode: 'CLO-3',
        },
      ],
    },
    {
      moduleNumber: 3,
      title: 'Object-Oriented Programming Fundamentals, Classes & Objects in Java',
      description: 'Object-oriented paradigm, class definitions, object instantiation, encapsulation, constructors, Java memory layout, arrays, and string handling.',
      sessionBlueprints: [
        {
          sessionNumber: 9,
          title: 'Classes, Objects and Encapsulation Fundamentals',
          objectives: [
            'Define Java classes, instantiate objects using new keyword, and manage object references.',
            'Enforce encapsulation using private fields, public getters, and setters.',
          ],
          topics: [
            {
              title: 'Classes & Object Instantiation',
              description: 'Class anatomy, instance fields and methods, memory references, and access modifiers.',
              subtopics: ['Class Definition and Instance Variables', 'Object Instantiation with new Keyword', 'Encapsulation and Access Modifiers (private, public)', 'Getter and Setter Methods'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 10,
          title: "Constructors, Keyword 'this' and Memory Lifecycle in Java",
          objectives: [
            'Construct default and parameterized constructors and apply constructor chaining using this().',
            'Understand JVM heap versus stack memory allocation and automatic garbage collection.',
          ],
          topics: [
            {
              title: 'Constructors & Memory Management',
              description: 'Object initialization, this keyword, constructor overloading, and JVM memory lifecycle.',
              subtopics: ['Default and Parameterized Constructors', 'Keyword this and Constructor Chaining', 'Stack vs Heap Memory in JVM', 'Automatic Garbage Collection Basics'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 11,
          title: 'Single-Dimensional and Multi-Dimensional Arrays in Java',
          objectives: [
            'Declare, instantiate, and traverse 1D and 2D arrays in Java with boundary safety.',
            'Implement array operations including search, minimum/maximum, and matrix manipulation.',
          ],
          topics: [
            {
              title: 'Arrays in Java',
              description: 'Array objects, index boundary safety, traversal loops, and 2D matrix manipulation.',
              subtopics: ['1D Array Declaration and Instantiation', 'Array Length and Bounds Checking', 'Enhanced for-each Loop Traversal', 'Two-Dimensional Arrays and Matrices'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 12,
          title: 'String Handling and the Java String Pool',
          objectives: [
            'Manipulate textual data and understand string immutability in the Java String Constant Pool.',
            'Utilize Java String API methods and contrast with mutable StringBuilder.',
          ],
          topics: [
            {
              title: 'Strings & StringBuilder',
              description: 'String immutability, string pool mechanics, comparison methods, and StringBuilder.',
              subtopics: ['String Immutability & String Constant Pool', 'String Comparison (.equals() vs ==)', 'Core String Class Methods', 'StringBuilder for Efficient Modification'],
            },
          ],
          cloCode: 'CLO-4',
        },
      ],
    },
    {
      moduleNumber: 4,
      title: 'OOP Inheritance, Polymorphism, Exception Handling & File I/O in Java',
      description: 'Class inheritance, method overriding, abstract classes, interfaces, checked and unchecked exception handling, text file I/O, and integrated Java application synthesis.',
      sessionBlueprints: [
        {
          sessionNumber: 13,
          title: 'Inheritance, Polymorphism and Method Overriding in Java',
          objectives: [
            'Implement class hierarchy using extends keyword and superclass constructor invocation with super.',
            'Demonstrate runtime polymorphism and method overriding with @Override annotation.',
          ],
          topics: [
            {
              title: 'Inheritance & Polymorphism',
              description: 'Superclasses and subclasses, super constructor chaining, method overriding, and dynamic dispatch.',
              subtopics: ['Class Inheritance with extends', 'super Keyword and Constructor Calls', 'Method Overriding and @Override', 'Runtime Polymorphism & Dynamic Dispatch'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 14,
          title: 'Abstract Classes and Interfaces in Java',
          objectives: [
            'Define abstract classes and declare abstract methods for shared template behavior.',
            'Implement multiple interfaces using implements keyword to design contract-driven software.',
          ],
          topics: [
            {
              title: 'Abstraction & Interfaces',
              description: 'abstract keyword, interface declarations, contract implementation, and default methods.',
              subtopics: ['abstract Classes and Abstract Methods', 'Interface Definition with implements', 'Multiple Interface Implementation', 'Default Methods in Interfaces'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 15,
          title: 'Exception Handling, Java File I/O & Application Synthesis',
          objectives: [
            'Handle runtime exceptions robustly using try, catch, finally, and custom exceptions.',
            'Perform text file reading/writing using Java I/O streams and assemble an integrated Java application.',
          ],
          topics: [
            {
              title: 'Exceptions, File I/O & Synthesis',
              description: 'Exception hierarchy, try-catch-finally blocks, Java file I/O, and application synthesis.',
              subtopics: ['Checked vs Unchecked Exceptions', 'try-catch-finally Exception Blocks', 'File Reading & Writing with Java I/O', 'Integrated Java Application Architecture'],
            },
          ],
          cloCode: 'CLO-6',
        },
      ],
    },
  ];
}

export function buildJavaPracticalLabs(): PracticalLabBlueprint[] {
  return [
    {
      labNumber: 1,
      labTitle: 'Java SDK Installation, IDE Setup & First Java Application',
      difficulty: 'BEGINNER',
      practicalObjective: 'Install the Java Development Kit (JDK), configure the local IDE, write, compile, and execute fundamental console programs.',
      implementationFocus: 'JDK toolchain, class syntax, public static void main(), System.out.println(), and basic compilation workflow.',
      exerciseFocus: [
        'Personal details display program',
        'Basic arithmetic expressions with integer and floating-point literals',
        'Area and perimeter calculation of geometric shapes in Java',
        'Temperature conversion (Celsius to Fahrenheit) using double types',
      ],
      practicalActivities: [
        'Verify JDK version using java --version and javac --version',
        'Compile first Java source file using javac and execute bytecode via java',
        'Implement formatted console output with System.out.println() and System.out.format()',
      ],
      expectedOutcome: 'A working local Java development environment and successfully executed compiled Java classes.',
    },
    {
      labNumber: 2,
      labTitle: 'Variables, Primitive Types and Scanner Console Input in Java',
      difficulty: 'EASY',
      practicalObjective: 'Read interactive console inputs using java.util.Scanner and evaluate arithmetic expressions with proper type conversions.',
      implementationFocus: 'Scanner input methods (nextInt, nextDouble, nextLine), variable scope, and type casting.',
      exerciseFocus: [
        'Student profile reader with mixed numeric and textual input',
        'Currency converter with double precision arithmetic',
        'Compound interest calculation with Math.pow()',
        'Type casting demonstrations (int to double, double to int)',
      ],
      practicalActivities: [
        'Instantiate Scanner object bound to System.in and consume various tokens',
        'Handle newline consumption issues when switching between nextInt() and nextLine()',
        'Format floating-point currency and decimal outputs with System.out.format()',
      ],
      expectedOutcome: 'Robust interactive console programs reading multi-type user data cleanly.',
    },
    {
      labNumber: 3,
      labTitle: 'Decision Making, Nested If-Else and Menu-Driven Calculator in Java',
      difficulty: 'EASY',
      practicalObjective: 'Implement conditional branching logic utilizing if-else ladders and multi-way switch statements.',
      implementationFocus: 'Relational/logical operators, boolean expressions, switch-case constructs, and input validation.',
      exerciseFocus: [
        'Even/odd and positive/negative/zero number classification',
        'Maximum of three numbers using nested if-else structures',
        'Student letter grade determination based on score ranges',
        'Menu-driven arithmetic calculator using Java switch expressions',
      ],
      practicalActivities: [
        'Design truth tables and implement conditional branching routines',
        'Build menu-driven calculator with error handling for division by zero',
        'Test boundary values and verify condition branch coverage',
      ],
      expectedOutcome: 'Modular Java branching programs responding correctly to dynamic user inputs.',
    },
    {
      labNumber: 4,
      labTitle: 'Iterative Loops, Factorial/Fibonacci Series and Star Patterns in Java',
      difficulty: 'EASY',
      practicalObjective: 'Construct iterative solutions using while, for, and do-while loops for mathematical series and nested patterns.',
      implementationFocus: 'Loop variables, termination conditions, nested iteration, break/continue statements.',
      exerciseFocus: [
        'Multiplication tables and sum of first N natural numbers',
        'Factorial calculation and Fibonacci series generation',
        'Prime number check and palindrome number verification',
        'Nested loop right-angled triangle and pyramid star patterns',
      ],
      practicalActivities: [
        'Trace loop execution dry runs and analyze boundary conditions',
        'Implement iterative series and verify loop invariant states',
        'Construct nested loops for 2D star and number pattern output',
      ],
      expectedOutcome: 'Robust iterative Java programs handling both fixed and dynamic loop counts.',
    },
    {
      labNumber: 5,
      labTitle: 'Modular Static Methods, Parameter Passing and Method Overloading in Java',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Decompose software into modular user-defined static methods with parameter passing and method overloading.',
      implementationFocus: 'Method signatures, pass-by-value semantics in Java, return types, and method overloading.',
      exerciseFocus: [
        'Modular mathematical utility methods (power, factorial, gcd)',
        'Method overloading for calculateArea() supporting circles, rectangles, and triangles',
        'Prime number verification method returning boolean status',
        'Recursive method for factorial calculation and Fibonacci terms',
      ],
      practicalActivities: [
        'Define clean method signatures with strict parameter typing',
        'Refactor monolithic main() logic into cohesive modular methods',
        'Observe pass-by-value behavior when passing primitive parameters',
      ],
      expectedOutcome: 'Well-structured modular Java code with clear separation of functional responsibilities.',
    },
    {
      labNumber: 6,
      labTitle: '1D Arrays, Linear Search and Min/Max Calculations in Java',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Allocate and manipulate single-dimensional arrays, compute statistical aggregates, and execute linear search.',
      implementationFocus: 'Array instantiation with new, length property, index bounds checking, and linear traversal.',
      exerciseFocus: [
        'Array initialization, input of N elements, and computing average',
        'Find maximum and minimum values with their respective indices',
        'Frequency count of a target element and duplicate detection',
        'Linear search implementation returning element index or -1',
      ],
      practicalActivities: [
        'Instantiate arrays from dynamic user input size',
        'Traverse arrays using both traditional for loops and enhanced for-each loops',
        'Handle ArrayIndexOutOfBoundsException edge cases defensively',
      ],
      expectedOutcome: 'Java array programs demonstrating correct indexing and boundary safety.',
    },
    {
      labNumber: 7,
      labTitle: '2D Matrices and Bubble Sort Algorithm in Java',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Manipulate two-dimensional arrays for matrix arithmetic and implement bubble sort on integer arrays.',
      implementationFocus: 'Nested loops for row-column indexing, matrix addition, and comparative sorting algorithms.',
      exerciseFocus: [
        'Matrix addition, subtraction, and scalar multiplication',
        'Matrix transpose and diagonal element summation',
        'Bubble sort algorithm to sort integer array in ascending order',
        'Binary search on a sorted Java array',
      ],
      practicalActivities: [
        'Implement nested loop input/output formatting for 2D grids',
        'Validate dimensional compatibility prior to matrix addition',
        'Trace and implement comparative bubble sort element swapping',
      ],
      expectedOutcome: 'Working matrix algebra and sorted array transformations in Java.',
    },
    {
      labNumber: 8,
      labTitle: 'Classes, Object Instantiation and Encapsulated Model Classes in Java',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Design object-oriented classes with private instance variables, public getters/setters, and constructors.',
      implementationFocus: 'Encapsulation, private/public access modifiers, this reference, and object instantiation.',
      exerciseFocus: [
        'Student class (id, name, marks) with grade calculation method',
        'Bank account class (accountNumber, balance) with deposit and withdraw methods',
        'Default and parameterized constructor chaining with this()',
        'Instantiating an array of Student objects and calculating class average',
      ],
      practicalActivities: [
        'Define encapsulated model classes in separate Java source files',
        'Instantiate multiple distinct objects and verify independent state',
        'Enforce business validation rules inside setter methods',
      ],
      expectedOutcome: 'Encapsulated Java classes modeling domain entities cleanly.',
    },
    {
      labNumber: 9,
      labTitle: 'OOP Inheritance, Method Overriding and Abstract Classes in Java',
      difficulty: 'ADVANCED',
      practicalObjective: 'Implement class hierarchies using extends, super constructor calls, method overriding, and abstract classes.',
      implementationFocus: 'Inheritance, super keyword, method overriding with @Override, abstract classes, and polymorphism.',
      exerciseFocus: [
        'Employee base class with SalariedEmployee and HourlyEmployee subclasses',
        'Geometric Shape abstract class with Circle and Rectangle implementations',
        'Overriding toString() method for descriptive object representation',
        'Polymorphic method accepting superclass reference and invoking overridden methods',
      ],
      practicalActivities: [
        'Construct inheritance hierarchies and verify superclass constructor execution',
        'Implement abstract methods in concrete subclasses',
        'Demonstrate dynamic method dispatch using polymorphic collections',
      ],
      expectedOutcome: 'Working Java class hierarchies illustrating clean object-oriented abstraction and polymorphism.',
    },
    {
      labNumber: 10,
      labTitle: 'Exception Handling, Text File I/O and Integrated Java Mini-Project',
      difficulty: 'ADVANCED',
      practicalObjective: 'Implement robust error handling with try-catch-finally and persist application records to a text file using Java I/O.',
      implementationFocus: 'try-catch-finally blocks, custom exceptions, FileWriter/Scanner file persistence, and application synthesis.',
      exerciseFocus: [
        'Input validation with custom InvalidDataException handling',
        'Write student/employee records to a persistent text file using FileWriter',
        'Read records back from the file using java.util.Scanner line-by-line',
        'Integrated menu-driven Student Record Management System mini-project',
      ],
      practicalActivities: [
        'Implement robust exception handling preventing application crashes',
        'Manage file opening, writing, reading, and closing resources properly',
        'Assemble classes, collections/arrays, methods, and file I/O into a working mini-project',
      ],
      expectedOutcome: 'A complete, working, persistent Java mini-project application demonstrating end-to-end programming mastery.',
    },
  ];
}

// ============================================================================
// 2. PYTHON BLUEPRINTS (0% C Contamination)
// ============================================================================

export function buildPythonTheoryModules(_level: LearnerLevel): ModuleBlueprint[] {
  return [
    {
      moduleNumber: 1,
      title: 'Foundations of Python Programming & Core Syntax',
      description: 'Introduction to Python ecosystem, interpreted execution, dynamic typing, variables, standard I/O, operators, and expression evaluation.',
      sessionBlueprints: [
        {
          sessionNumber: 1,
          title: 'Introduction to Python Platform and Execution Model',
          objectives: [
            'Understand computational problem-solving and Python design philosophy.',
            'Examine Python interpreter lifecycle, interactive REPL, and script execution.',
          ],
          topics: [
            {
              title: 'Python Overview & REPL',
              description: 'Python design philosophy, installation, bytecode compilation, and the REPL.',
              subtopics: ['What is Python', 'Interpreted Execution Model', 'Python REPL & Script Execution', 'Writing First Python Script'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 2,
          title: 'Variables, Dynamic Typing and Core Data Types in Python',
          objectives: [
            'Declare and manage dynamically typed variables in Python.',
            'Distinguish numeric types (int, float, complex), booleans, and NoneType.',
          ],
          topics: [
            {
              title: 'Dynamic Typing & Numbers',
              description: 'Variable binding, type inference, numeric operations, and type conversion.',
              subtopics: ['Dynamic Variable Binding', 'Numeric Types (int, float, complex)', 'Type Conversion Functions', 'None and Boolean Logic'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 3,
          title: 'Interactive Console I/O and String Formatting in Python',
          objectives: [
            'Read console input using input() and format output using f-strings and format().',
            'Evaluate arithmetic, comparison, logical, and identity operators.',
          ],
          topics: [
            {
              title: 'Console I/O & Operators',
              description: 'Input handling, f-string interpolation, and operator expressions in Python.',
              subtopics: ['User Input with input()', 'f-String Formatting Syntax', 'Arithmetic and Comparison Operators', 'Logical (and, or, not) and Identity Operators'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 4,
          title: 'Python Strings, Indexing, Slicing and String Methods',
          objectives: [
            'Perform string manipulation, sequence indexing, negative indexing, and slicing.',
            'Utilize standard string methods including split(), join(), strip(), and replace().',
          ],
          topics: [
            {
              title: 'Strings & Slicing',
              description: 'String immutability, index slicing syntax [start:stop:step], and built-in methods.',
              subtopics: ['Sequence Indexing & Negative Indices', 'String Slicing Mechanics', 'Essential String Methods', 'String Immutability in Python'],
            },
          ],
          cloCode: 'CLO-2',
        },
      ],
    },
    {
      moduleNumber: 2,
      title: 'Control Flow, Iteration & Pythonic Data Structures',
      description: 'Conditional decision branching, while/for loops, range(), list comprehensions, tuples, and dictionaries.',
      sessionBlueprints: [
        {
          sessionNumber: 5,
          title: 'Conditional Branching and Decision Logic in Python',
          objectives: [
            'Implement branching decisions using if, elif, and else blocks with strict indentation.',
            'Utilize ternary conditional expressions and match-case structural pattern matching.',
          ],
          topics: [
            {
              title: 'Conditional Branching',
              description: 'Indentation rules, if-elif-else ladders, ternary expressions, and match-case.',
              subtopics: ['Indentation and Code Blocks', 'if-elif-else Structures', 'Ternary Conditional Expressions', 'Structural Pattern Matching (match-case)'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 6,
          title: 'Iterative Loops and Sequence Traversal in Python',
          objectives: [
            'Develop iterative execution routines using while and for-in loops with range().',
            'Control loop iteration using break, continue, and loop else clauses.',
          ],
          topics: [
            {
              title: 'Loops & Iterators',
              description: 'for loops over sequences, range() generation, while loops, and loop control.',
              subtopics: ['while Loop Iteration', 'for-in Loops and range() Generator', 'break, continue, and pass', 'Loop else Clause Behavior'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 7,
          title: 'Lists, Mutability and List Comprehensions in Python',
          objectives: [
            'Manipulate mutable list collections, appending, slicing, and sorting elements.',
            'Write clean, idiomatic list comprehensions for data filtering and transformation.',
          ],
          topics: [
            {
              title: 'Lists & Comprehensions',
              description: 'List operations, in-place mutation, slicing, and list comprehension syntax.',
              subtopics: ['List Creation and Mutation', 'List Methods (append, pop, sort)', 'List Slicing and Indexing', 'List Comprehension Syntax'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 8,
          title: 'Tuples, Sets and Dictionaries in Python',
          objectives: [
            'Utilize immutable tuples, unique sets, and key-value mapping dictionaries in Python.',
            'Iterate through dictionary keys, values, and items efficiently.',
          ],
          topics: [
            {
              title: 'Tuples, Sets & Dictionaries',
              description: 'Tuple immutability, set operations (union, intersection), and dictionary mapping.',
              subtopics: ['Tuples vs Lists', 'Set Uniqueness and Operations', 'Dictionary Key-Value Mapping', 'Dictionary Comprehension & Iteration'],
            },
          ],
          cloCode: 'CLO-4',
        },
      ],
    },
    {
      moduleNumber: 3,
      title: 'Modular Functions, Scope & Python Modules',
      description: 'Function definitions, arguments (*args, **kwargs), return values, scope (LEGB rule), lambda functions, and modules.',
      sessionBlueprints: [
        {
          sessionNumber: 9,
          title: 'Defining Functions, Parameters and Return Semantics',
          objectives: [
            'Define modular Python functions using def with positional and keyword arguments.',
            'Handle default parameter values and multi-value returns as tuples.',
          ],
          topics: [
            {
              title: 'Functions & Parameters',
              description: 'def syntax, positional and keyword arguments, default values, and returns.',
              subtopics: ['Function Definition with def', 'Positional vs Keyword Arguments', 'Default Argument Values', 'Returning Multiple Values as Tuples'],
            },
          ],
          cloCode: 'CLO-3',
        },
        {
          sessionNumber: 10,
          title: 'Variable Arguments (*args, **kwargs) and Scope (LEGB)',
          objectives: [
            'Accept arbitrary argument counts using *args and **kwargs.',
            'Explain Python variable scope following the LEGB rule (Local, Enclosing, Global, Built-in).',
          ],
          topics: [
            {
              title: 'Arbitrary Args & LEGB Scope',
              description: 'Packing and unpacking operators (*, **), global/nonlocal keywords, and LEGB scope.',
              subtopics: ['Arbitrary Positional Args (*args)', 'Arbitrary Keyword Args (**kwargs)', 'The LEGB Scope Rule', 'global and nonlocal Keywords'],
            },
          ],
          cloCode: 'CLO-3',
        },
        {
          sessionNumber: 11,
          title: 'Lambda Functions, Functional Tools and Standard Modules',
          objectives: [
            'Write concise anonymous lambda expressions and utilize map(), filter(), and sorted().',
            'Import and organize code using standard Python modules (math, random, datetime).',
          ],
          topics: [
            {
              title: 'Lambdas & Standard Modules',
              description: 'Anonymous functions, functional higher-order functions, and module import syntax.',
              subtopics: ['Lambda Function Syntax', 'map(), filter(), and sorted() with Key Functions', 'import and from ... import Syntax', 'Standard Library Overview (math, random)'],
            },
          ],
          cloCode: 'CLO-3',
        },
        {
          sessionNumber: 12,
          title: 'File I/O Operations and Context Managers in Python',
          objectives: [
            'Read and write text files safely using the with open() context manager.',
            'Process file content line-by-line and handle file existence edge cases.',
          ],
          topics: [
            {
              title: 'File I/O & Context Managers',
              description: 'open() modes (r, w, a), with context managers, reading and writing files.',
              subtopics: ['File Modes and the open() Function', 'with Statement Context Managers', 'Reading Lines with readlines() and Iterators', 'Writing Text and Appending Data'],
            },
          ],
          cloCode: 'CLO-6',
        },
      ],
    },
    {
      moduleNumber: 4,
      title: 'Object-Oriented Python, Exceptions & Project Synthesis',
      description: 'Classes, objects, __init__ constructor, self reference, inheritance, exception handling with try-except, and application synthesis.',
      sessionBlueprints: [
        {
          sessionNumber: 13,
          title: 'Classes, Objects, __init__ and Methods in Python',
          objectives: [
            'Define classes in Python, initialize instances with __init__, and explain self reference.',
            'Differentiate between instance variables and class attributes.',
          ],
          topics: [
            {
              title: 'Classes & Instances in Python',
              description: 'Class syntax, __init__ constructor, instance attributes, methods, and self.',
              subtopics: ['class Definition Syntax', 'The __init__() Initializer Method', 'The Role of self Reference', 'Instance Variables vs Class Attributes'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 14,
          title: 'Inheritance, Method Overriding and Special Magic Methods',
          objectives: [
            'Implement class inheritance and call superclass methods with super().',
            'Utilize special magic methods including __str__, __repr__, and __len__.',
          ],
          topics: [
            {
              title: 'Inheritance & Magic Methods',
              description: 'Subclasses, super() delegation, method overriding, and dunder magic methods.',
              subtopics: ['Single Inheritance and Subclasses', 'super() Function Usage', 'Method Overriding in Subclasses', 'Magic Methods (__str__, __repr__, __len__)'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 15,
          title: 'Exception Handling, Robust Error Recovery & Project Synthesis',
          objectives: [
            'Implement structured error recovery using try, except, else, and finally blocks.',
            'Synthesize functions, classes, data structures, and file I/O into a complete Python project.',
          ],
          topics: [
            {
              title: 'Exceptions & Project Architecture',
              description: 'Exception hierarchy, try-except-finally blocks, and integrated application architecture.',
              subtopics: ['try-except Block Syntax', 'Handling Specific Exception Types', 'else and finally Blocks', 'Modular Python Application Project Synthesis'],
            },
          ],
          cloCode: 'CLO-6',
        },
      ],
    },
  ];
}

export function buildPythonPracticalLabs(): PracticalLabBlueprint[] {
  return [
    {
      labNumber: 1,
      labTitle: 'Python Environment Setup, REPL & First Script Execution',
      difficulty: 'BEGINNER',
      practicalObjective: 'Set up Python, run the interactive REPL, create scripts, and execute fundamental I/O operations.',
      implementationFocus: 'Python interpreter, script execution, print() function, comments, and basic arithmetic.',
      exerciseFocus: [
        'Personal bio display script',
        'Arithmetic calculations with integer and float types',
        'Area of circle and rectangle using math module',
        'Temperature conversion script (Celsius to Fahrenheit)',
      ],
      practicalActivities: [
        'Verify Python installation with python --version',
        'Run interactive REPL commands and inspect expression outputs',
        'Write and execute first Python script from the command line',
      ],
      expectedOutcome: 'A functional local Python development environment and successfully executed Python scripts.',
    },
    {
      labNumber: 2,
      labTitle: 'Variables, Dynamic Typing & Interactive User Input in Python',
      difficulty: 'EASY',
      practicalObjective: 'Capture user data using input(), cast types explicitly, and format outputs using f-strings.',
      implementationFocus: 'input() string return, type casting (int, float), f-string interpolation.',
      exerciseFocus: [
        'Interactive bill calculator with tip percentage calculation',
        'BMI calculator reading height and weight inputs',
        'Age in days and hours calculator',
        'Formatted receipt generator using f-string alignment',
      ],
      practicalActivities: [
        'Capture string inputs and cast to appropriate numeric types',
        'Format decimal currencies and table columns with f-strings',
        'Detect and prevent ValueError on invalid numeric inputs',
      ],
      expectedOutcome: 'Interactive console scripts reading multi-type input cleanly.',
    },
    {
      labNumber: 3,
      labTitle: 'Conditional Branching & Menu-Driven Programs in Python',
      difficulty: 'EASY',
      practicalObjective: 'Implement conditional branching logic using if, elif, and else with strict indentation.',
      implementationFocus: 'Boolean expressions, logical operators (and, or, not), if-elif-else ladders.',
      exerciseFocus: [
        'Odd/even and positive/negative/zero number classifier',
        'Student grade calculation based on percentage scores',
        'Leap year verification algorithm',
        'Menu-driven calculator program supporting multiple operations',
      ],
      practicalActivities: [
        'Construct indented conditional blocks and test condition paths',
        'Build menu-driven calculator with division by zero validation',
        'Test boundary values across all conditional branches',
      ],
      expectedOutcome: 'Working branching Python scripts handling diverse input scenarios.',
    },
    {
      labNumber: 4,
      labTitle: 'Iterative Loops, Mathematical Series & Pattern Printing in Python',
      difficulty: 'EASY',
      practicalObjective: 'Construct iterative loops using while and for with range() for series and nested patterns.',
      implementationFocus: 'for loops with range(), while loops, loop control (break, continue), nested loops.',
      exerciseFocus: [
        'Sum of first N natural numbers and factorial calculation',
        'Fibonacci sequence generation up to N terms',
        'Prime number verification and prime range generator',
        'Nested loop star and number pyramid pattern printing',
      ],
      practicalActivities: [
        'Trace loop variables and analyze boundary conditions with range()',
        'Implement break and continue to optimize loop performance',
        'Construct 2D geometric patterns using nested for loops',
      ],
      expectedOutcome: 'Iterative Python programs generating mathematical series and visual patterns.',
    },
    {
      labNumber: 5,
      labTitle: 'Lists, Slicing, Sorting and List Comprehensions in Python',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Manipulate lists, perform sequence slicing, sort data, and write clean list comprehensions.',
      implementationFocus: 'List mutability, slicing [start:stop:step], append/pop/sort methods, list comprehensions.',
      exerciseFocus: [
        'List input, computing aggregate statistics (sum, min, max, average)',
        'Remove duplicates from a list while preserving order',
        'Linear search and element frequency counter',
        'List comprehensions to filter even numbers and square values',
      ],
      practicalActivities: [
        'Manipulate lists in-place and compare with creating new list copies',
        'Perform advanced slicing operations (reverse list with [::-1])',
        'Transform data collections using concise list comprehension syntax',
      ],
      expectedOutcome: 'Proficiency in idiomatic Python list operations and comprehensions.',
    },
    {
      labNumber: 6,
      labTitle: 'Tuples, Sets and Dictionary Data Mappings in Python',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Utilize immutable tuples, unique sets, and key-value mapping dictionaries in Python.',
      implementationFocus: 'Tuples, set operations (union, intersection), dictionary keys, values, and items.',
      exerciseFocus: [
        'Student grade book mapping student names to test scores in a dictionary',
        'Word frequency counter reading a paragraph of text',
        'Set operations to find common elements between two rosters',
        'Invert a dictionary (swap keys and values)',
      ],
      practicalActivities: [
        'Create and access dictionary records with get() method and defaults',
        'Iterate over dictionaries using keys(), values(), and items()',
        'Perform fast membership testing using sets',
      ],
      expectedOutcome: 'Data processing scripts utilizing appropriate Python collections.',
    },
    {
      labNumber: 7,
      labTitle: 'Modular Functions, Arbitrary Arguments and Scope in Python',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Decompose code into modular functions with default parameters, *args, **kwargs, and return values.',
      implementationFocus: 'def syntax, return values, *args, **kwargs, docstrings, LEGB scope.',
      exerciseFocus: [
        'Math utility module with prime, factorial, and power functions',
        'Function accepting *args to compute sum and average of arbitrary numbers',
        'Function accepting **kwargs to print formatted user profile cards',
        'Demonstrate local versus global variable scope and global keyword',
      ],
      practicalActivities: [
        'Write modular functions with clean type hints and docstrings',
        'Pass arbitrary arguments and unpack tuples/dictionaries',
        'Verify scope boundaries and isolate variable lifetimes',
      ],
      expectedOutcome: 'Reusable, modular Python functions with robust parameter handling.',
    },
    {
      labNumber: 8,
      labTitle: 'Text File I/O and Persistent Data Storage in Python',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Read and write text files safely using the with open() context manager.',
      implementationFocus: 'File modes (r, w, a), with statement, readline()/readlines(), strip().',
      exerciseFocus: [
        'Write user log entries to a text file with timestamps',
        'Read a file line-by-line, count lines, words, and characters',
        'Search for specific keywords in a text file and print matching lines',
        'Save and load structured records as comma-separated values (CSV)',
      ],
      practicalActivities: [
        'Open and close file streams safely using with open() blocks',
        'Strip trailing newlines and handle empty line edge cases',
        'Implement append mode to maintain persistent execution logs',
      ],
      expectedOutcome: 'Python scripts performing persistent text file input and output safely.',
    },
    {
      labNumber: 9,
      labTitle: 'Classes, Objects, __init__ and Inheritance in Python',
      difficulty: 'ADVANCED',
      practicalObjective: 'Implement object-oriented classes with __init__, instance attributes, methods, and single inheritance.',
      implementationFocus: 'class syntax, __init__ constructor, self reference, inheritance, super(), __str__.',
      exerciseFocus: [
        'BankAccount class with balance, deposit, withdraw, and display methods',
        'Person base class and Student subclass inheriting common attributes',
        'Implementing __str__() for human-readable object representation',
        'Instantiating a list of objects and calculating aggregate metrics',
      ],
      practicalActivities: [
        'Define clean classes with encapsulated methods and instance attributes',
        'Call super().__init__() in child class constructors',
        'Test method overriding and polymorphic behavior across objects',
      ],
      expectedOutcome: 'Object-oriented Python classes modeling real-world domain entities.',
    },
    {
      labNumber: 10,
      labTitle: 'Exception Handling & Integrated Python Application Mini-Project',
      difficulty: 'ADVANCED',
      practicalObjective: 'Implement structured exception handling with try-except-finally and build an integrated Python mini-project.',
      implementationFocus: 'try-except-else-finally blocks, custom exceptions, file persistence, application architecture.',
      exerciseFocus: [
        'Input validation handling ValueError and ZeroDivisionError',
        'Custom InvalidAgeException or InsufficientFundsException definition',
        'Persistent file-backed Student Management System or Expense Tracker',
        'Menu-driven CLI loop with clean exit and state persistence',
      ],
      practicalActivities: [
        'Wrap critical operations in structured try-except blocks',
        'Persist application state to a local text/JSON file on exit',
        'Assemble functions, classes, collections, and file I/O into a complete project',
      ],
      expectedOutcome: 'A complete, working, persistent Python mini-project application demonstrating comprehensive language mastery.',
    },
  ];
}

// ============================================================================
// 3. C BLUEPRINTS (For C Subjects Only)
// ============================================================================

export function buildCTheoryModules(_level: LearnerLevel): ModuleBlueprint[] {
  return [
    {
      moduleNumber: 1,
      title: 'Foundations of Programming, Problem Solving & C Basics',
      description: 'Problem-solving methodology, algorithms, flowcharts, compilation workflow, source program structure, variables, constants and basic I/O in C.',
      sessionBlueprints: [
        {
          sessionNumber: 1,
          title: 'Introduction to Programming and C Language',
          objectives: [
            'Understand computational problem-solving, algorithms, flowcharts, and pseudocode.',
            'Identify the history, core features, and execution lifecycle of the C programming language.',
          ],
          topics: [
            {
              title: 'Problem-Solving & Algorithms',
              description: 'Core programming concepts, algorithm development, flowchart symbols, and pseudocode.',
              subtopics: ['What is Programming', 'Algorithms and Flowcharts', 'Pseudocode Conventions', 'Features of C'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 2,
          title: 'C Programming Environment and Program Structure',
          objectives: [
            'Examine the structure of a C program including header files and main().',
            'Understand the compilation lifecycle: preprocessor, compiler, assembler, linker, and executable.',
          ],
          topics: [
            {
              title: 'Program Structure & Compilation',
              description: 'Anatomy of source files, header directives, main entry point, and compilation stages.',
              subtopics: ['Program Structure', 'Header Files and Directives', 'Compilation and Execution Stages', 'Writing First Program'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 3,
          title: 'Variables, Constants and Fundamental Data Types',
          objectives: [
            'Declare, define, and initialize variables and constants using appropriate memory representations.',
            'Distinguish primary primitive data types, keywords, identifiers, and format specifiers.',
          ],
          topics: [
            {
              title: 'Variables & Data Types',
              description: 'Primitive types (int, char, float, double), type modifiers, variable naming conventions, and constants.',
              subtopics: ['Identifiers and Keywords', 'Primary Data Types (int, char, float, double)', 'Type Modifiers (signed, unsigned, short, long)', 'Constants and Literals'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 4,
          title: 'Formatted Input, Output and Operators in C',
          objectives: [
            'Execute formatted user input and output operations using printf() and scanf().',
            'Evaluate expressions using arithmetic, relational, logical, assignment, increment, and bitwise operators.',
          ],
          topics: [
            {
              title: 'Input, Output & Operators',
              description: 'Standard library I/O, format specifiers, escape sequences, operator precedence, and associativity.',
              subtopics: ['printf() and scanf() Formatting', 'Arithmetic and Relational Operators', 'Logical and Assignment Operators', 'Operator Precedence and Associativity'],
            },
          ],
          cloCode: 'CLO-2',
        },
      ],
    },
    {
      moduleNumber: 2,
      title: 'Control Flow: Decision Making, Loops & Modular Functions',
      description: 'Conditional branching structures, multi-way decision ladders, iterative loop constructs, functions, variable scope, and storage classes.',
      sessionBlueprints: [
        {
          sessionNumber: 5,
          title: 'Decision Making and Conditional Branching',
          objectives: [
            'Construct conditional branching logic using if, if-else, and nested if constructs.',
            'Implement multi-way selection using switch-case statements and conditional ternary operators.',
          ],
          topics: [
            {
              title: 'Conditional Branching',
              description: 'Branching decisions, condition evaluation, else-if ladders, and switch-case syntax.',
              subtopics: ['Simple if and if-else', 'Nested if and else-if Ladder', 'switch-case Statements', 'Conditional Ternary Operator'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 6,
          title: 'Loops and Iteration Structures',
          objectives: [
            'Develop repetitive execution routines using for, while, and do-while loops.',
            'Control loop flow using break, continue, and analyze loop invariants.',
          ],
          topics: [
            {
              title: 'Iterative Loops',
              description: 'Entry-controlled and exit-controlled loops, loop termination conditions, and jump statements.',
              subtopics: ['while Loop Constructs', 'for Loop Syntax and Semantics', 'do-while Exit-Controlled Loops', 'break and continue Statements'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 7,
          title: 'Problem Solving and Iterative Patterns',
          objectives: [
            'Formulate iterative algorithms for series generation, mathematical calculations, and nested loop patterns.',
            'Trace code systematically with dry runs to detect and resolve logical errors.',
          ],
          topics: [
            {
              title: 'Nested Loops & Problem Patterns',
              description: 'Multi-level iteration, pattern printing, mathematical series, and execution dry runs.',
              subtopics: ['Nested Loops', 'Number and Star Patterns', 'Factorial, Prime and Fibonacci Series', 'Dry Run and Code Tracing'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 8,
          title: 'Functions and Modular Program Decomposition',
          objectives: [
            'Decompose software into modular, reusable user-defined functions.',
            'Explain function prototypes, definitions, parameter passing mechanisms, and return types.',
          ],
          topics: [
            {
              title: 'Functions & Modularity',
              description: 'Modular programming, function declaration, parameters, arguments, and return values.',
              subtopics: ['Function Declaration and Prototypes', 'Function Definitions and Calls', 'Passing Arguments to Functions', 'Return Statement and Return Types'],
            },
          ],
          cloCode: 'CLO-3',
        },
      ],
    },
    {
      moduleNumber: 3,
      title: 'Arrays, Strings & Memory Management in C',
      description: 'One-dimensional arrays, multidimensional matrices, array traversal, character arrays, string processing, and pointer fundamentals.',
      sessionBlueprints: [
        {
          sessionNumber: 9,
          title: 'Single-Dimensional and Multi-Dimensional Arrays',
          objectives: [
            'Declare, initialize, and traverse one-dimensional and two-dimensional arrays in memory.',
            'Implement array operations including sum, average, maximum/minimum, and matrix addition.',
          ],
          topics: [
            {
              title: 'Arrays in Memory',
              description: 'Contiguous memory allocation, index boundaries, 1D array operations, and 2D matrix manipulation.',
              subtopics: ['1D Array Declaration and Initialization', 'Array Traversal and Bound Safety', 'Two-Dimensional Arrays and Matrices', 'Matrix Addition and Transpose'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 10,
          title: 'Strings and Textual Data Processing',
          objectives: [
            'Manipulate character arrays and understand null-terminated string representation in C.',
            'Utilize standard string library functions (strlen, strcpy, strcat, strcmp) and custom string algorithms.',
          ],
          topics: [
            {
              title: 'Strings & Character Arrays',
              description: 'Null termination, string I/O (gets/puts/fgets), string library operations, and palindrome checking.',
              subtopics: ['Character Arrays vs Strings', 'String Input/Output with fgets/puts', 'Standard String Functions (string.h)', 'Custom String Manipulation Functions'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 11,
          title: 'Pointers and Memory Addressing in C',
          objectives: [
            'Explain memory addresses, pointer declaration, address-of (&), and dereferencing (*) operators.',
            'Demonstrate the relationship between pointers and arrays, and implement pass-by-reference using pointers.',
          ],
          topics: [
            {
              title: 'Pointers & Memory Concepts',
              description: 'Memory architecture, pointer variables, pointer arithmetic, and passing pointers to functions.',
              subtopics: ['Pointer Declaration and Initialization', 'Dereferencing and Address Operators', 'Pointer Arithmetic and Arrays', 'Call-by-Reference with Pointers'],
            },
          ],
          cloCode: 'CLO-5',
        },
      ],
    },
    {
      moduleNumber: 4,
      title: 'Structures, Dynamic Memory, Files & Project Synthesis in C',
      description: 'User-defined composite types, heap memory allocation, persistent file stream I/O, debugging, and comprehensive application development in C.',
      sessionBlueprints: [
        {
          sessionNumber: 12,
          title: 'Structures, Unions and Enumerations',
          objectives: [
            'Define composite user-defined data structures using struct, union, and typedef.',
            'Manipulate nested structures, arrays of structures, and pass structures to functions.',
          ],
          topics: [
            {
              title: 'Composite User-Defined Types',
              description: 'struct definition, dot operator, array of structures, unions, enum, and typedef.',
              subtopics: ['struct Definition and Member Access', 'Arrays of Structures', 'Unions vs Structures', 'typedef and Enumerations (enum)'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 13,
          title: 'Dynamic Memory Allocation and Heap Management',
          objectives: [
            'Allocate and release dynamic heap memory using malloc(), calloc(), realloc(), and free().',
            'Detect and prevent memory leaks, dangling pointers, and invalid heap operations.',
          ],
          topics: [
            {
              title: 'Dynamic Memory Management',
              description: 'Stack vs heap, dynamic arrays, memory reallocation, and safe deallocation.',
              subtopics: ['malloc() and calloc() Syntax', 'free() and Deallocation', 'realloc() for Dynamic Resizing', 'Memory Leak and Dangling Pointer Prevention'],
            },
          ],
          cloCode: 'CLO-5',
        },
        {
          sessionNumber: 14,
          title: 'File Handling and Persistent Stream I/O in C',
          objectives: [
            'Manage file streams in C: open, read, write, and close files in text and binary modes.',
            'Utilize file I/O functions including fopen, fclose, fprintf, fscanf, fgetc, and fputc.',
          ],
          topics: [
            {
              title: 'File Stream Operations',
              description: 'FILE pointer, file modes (r, w, a), formatted file I/O, and EOF handling.',
              subtopics: ['File Pointers and fopen/fclose', 'Text File Reading and Writing', 'Binary File Operations (fread/fwrite)', 'Error Handling in File Operations'],
            },
          ],
          cloCode: 'CLO-6',
        },
        {
          sessionNumber: 15,
          title: 'Integrated C Programming, Debugging and Application Synthesis',
          objectives: [
            'Synthesize functions, arrays, structures, pointers, and files into an integrated software project.',
            'Apply systematic debugging techniques, compiler flags, and defensive programming practices.',
          ],
          topics: [
            {
              title: 'Application Architecture & Best Practices',
              description: 'Modular code design, defensive programming, compiler warnings, debugging techniques, and project architecture.',
              subtopics: ['Code Modularity and Header Splitting', 'Defensive Programming & Input Validation', 'Systematic Debugging and Compiler Flags', 'Mini-Project Architecture & Demonstration'],
            },
          ],
          cloCode: 'CLO-6',
        },
      ],
    },
  ];
}

export function buildCPracticalLabs(): PracticalLabBlueprint[] {
  return [
    {
      labNumber: 1,
      labTitle: 'Programming Environment Setup & Basic I/O Programs in C',
      difficulty: 'BEGINNER',
      practicalObjective: 'Install and configure the C compiler/IDE, write, compile, and execute fundamental input/output programs with arithmetic calculations.',
      implementationFocus: 'Compiler configuration, main() program structure, printf() formatting, scanf() user input, and arithmetic operations.',
      exerciseFocus: [
        'Personal details display program',
        'Arithmetic operations (sum, difference, product, quotient)',
        'Area and perimeter of geometric shapes',
        'Temperature conversion (Celsius to Fahrenheit)',
      ],
      practicalActivities: [
        'Set up compiler/IDE and compile first Hello World program',
        'Implement user input programs with formatted specifiers (%d, %f, %c)',
        'Debug basic syntax errors and observe compiler warnings',
      ],
      expectedOutcome: 'A working local development environment and basic compiled programs executing formatted I/O.',
    },
    {
      labNumber: 2,
      labTitle: 'Decision Making & Conditional Branching Programs in C',
      difficulty: 'EASY',
      practicalObjective: 'Implement programs utilizing relational and logical operators with if, if-else, else-if ladder, and switch-case statements.',
      implementationFocus: 'Conditional decision making, multi-way branching, menu-driven programs, and input validation.',
      exerciseFocus: [
        'Even/odd and positive/negative number verification',
        'Maximum of two and three numbers using nested if-else',
        'Student grade calculation based on percentage marks',
        'Menu-driven arithmetic calculator using switch-case',
      ],
      practicalActivities: [
        'Design truth tables and implement conditional branching programs',
        'Build a menu-driven calculator with error handling for division by zero',
        'Test boundary values and verify condition correctness',
      ],
      expectedOutcome: 'Modular branching programs responding correctly to dynamic user inputs.',
    },
    {
      labNumber: 3,
      labTitle: 'Iterative Loops and Pattern Programming in C',
      difficulty: 'EASY',
      practicalObjective: 'Construct iterative solutions using while, for, and do-while loops for mathematical series and nested patterns.',
      implementationFocus: 'Loop variables, termination conditions, loop control (break/continue), and nested iteration.',
      exerciseFocus: [
        'Multiplication tables and sum of N natural numbers',
        'Factorial calculation and Fibonacci series generation',
        'Prime number check and reverse of a number (palindrome check)',
        'Nested loops for right-angled triangle and pyramid star patterns',
      ],
      practicalActivities: [
        'Write and trace loop execution dry-runs on paper and in code',
        'Implement mathematical series and analyze loop boundary conditions',
        'Construct nested loops for 2D star and number pattern output',
      ],
      expectedOutcome: 'Robust iterative programs handling both fixed and dynamic loop counts.',
    },
    {
      labNumber: 4,
      labTitle: 'Modular Functions & Parameter Passing in C',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Decompose software into modular user-defined functions utilizing parameter passing and return values.',
      implementationFocus: 'Function prototypes, call-by-value, local vs global scope, and recursive mathematical functions.',
      exerciseFocus: [
        'Calculator operations organized as distinct modular functions',
        'Mathematical utility functions (power, factorial, gcd)',
        'Prime number checking function returning boolean status',
        'Recursive function for factorial and Fibonacci terms',
      ],
      practicalActivities: [
        'Create function prototypes and definitions with strict parameter typing',
        'Refactor monolithic main() code into small reusable functions',
        'Verify variable scope and observe lifetime of local variables',
      ],
      expectedOutcome: 'Well-organized modular code with clear separation of functional responsibilities.',
    },
    {
      labNumber: 5,
      labTitle: 'Single-Dimensional Arrays and Searching Algorithms in C',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Implement array storage, linear traversal, statistical calculations, and linear search in arrays.',
      implementationFocus: 'Array index safety, bound checking, traversal loops, and sequential search algorithms.',
      exerciseFocus: [
        'Array input, output, sum, and average of N numbers',
        'Find maximum, minimum, and their index positions in an array',
        'Count frequency of an element and search for duplicates',
        'Linear search implementation returning element position or -1',
      ],
      practicalActivities: [
        'Allocate and populate integer arrays from user input',
        'Perform linear array traversals to compute aggregate metrics',
        'Execute search algorithms and handle element-not-found edge cases',
      ],
      expectedOutcome: 'Array programs demonstrating correct memory indexing and search execution.',
    },
    {
      labNumber: 6,
      labTitle: 'Two-Dimensional Matrices and Array Sorting in C',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Manipulate 2D multidimensional arrays for matrix operations and implement basic sorting algorithms.',
      implementationFocus: 'Nested loops for row-column indexing, matrix addition/multiplication, and bubble sort.',
      exerciseFocus: [
        'Matrix addition, subtraction, and scalar multiplication',
        'Matrix transpose and diagonal element summation',
        'Bubble sort algorithm to sort numbers in ascending order',
        'Selection sort implementation on an array of integers',
      ],
      practicalActivities: [
        'Implement 2D array nested loop input/output formatting',
        'Perform matrix arithmetic and validate dimensional compatibility',
        'Trace and implement comparative bubble sort element swapping',
      ],
      expectedOutcome: 'Working matrix algebra and sorted array transformations.',
    },
    {
      labNumber: 7,
      labTitle: 'Strings, Character Arrays & Text Manipulation in C',
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Process character arrays, null-terminated strings, and implement custom text algorithms without library dependencies.',
      implementationFocus: 'Null character (\\0) safety, string traversal, string manipulation, and string library functions.',
      exerciseFocus: [
        'String length, string copy, and string concatenation without library functions',
        'String reversal and palindrome verification',
        'Count vowels, consonants, digits, and spaces in a sentence',
        'Alphabetical string comparison using strcmp() and custom loops',
      ],
      practicalActivities: [
        'Read strings with spaces using safe fgets() and strip trailing newline',
        'Implement character-by-character string reversal in place',
        'Compare custom string algorithms against standard string.h functions',
      ],
      expectedOutcome: 'Text processing programs that handle null termination cleanly without buffer overflows.',
    },
    {
      labNumber: 8,
      labTitle: 'Pointers & Memory Addressing Operations in C',
      difficulty: 'ADVANCED',
      practicalObjective: 'Demonstrate pointer operations, address arithmetic, array traversal via pointers, and call-by-reference.',
      implementationFocus: 'Pointer dereferencing (*), address-of (&), pointer swapping, and array pointer arithmetic.',
      exerciseFocus: [
        'Variable address display and pointer dereference demonstration',
        'Swap two numbers using call-by-reference (pointer arguments)',
        'Traverse and sum array elements using pointer arithmetic (*(ptr + i))',
        'Find string length using character pointers',
      ],
      practicalActivities: [
        'Inspect hexadecimal memory addresses of variables and pointers',
        'Implement function with pointer arguments to modify caller state',
        'Compare array indexing notation with pointer offset notation',
      ],
      expectedOutcome: 'Mastery of direct memory manipulation and pointer parameter passing.',
    },
    {
      labNumber: 9,
      labTitle: 'Structures, Unions & Dynamic Memory Allocation in C',
      difficulty: 'ADVANCED',
      practicalObjective: 'Define composite data structures, create arrays of structures, and allocate dynamic memory with malloc/free.',
      implementationFocus: 'struct definitions, dot operator, array of structures, and heap memory allocation with malloc/free.',
      exerciseFocus: [
        'Student record structure (rollNo, name, marks) with grade calculation',
        'Array of employee structures with search by ID or department',
        'Dynamic integer array allocation using malloc() and free()',
        'Reallocate array capacity dynamically using realloc()',
      ],
      practicalActivities: [
        'Define structured composite types and read multiple student records',
        'Allocate dynamic heap memory, populate values, and release with free()',
        'Verify pointer safety after memory release to prevent dangling references',
      ],
      expectedOutcome: 'Structured multi-field records and dynamic heap memory management.',
    },
    {
      labNumber: 10,
      labTitle: 'File Handling & Integrated Application Mini-Project in C',
      difficulty: 'ADVANCED',
      practicalObjective: 'Implement persistent file stream storage and develop a complete menu-driven C mini-project.',
      implementationFocus: 'File creation, sequential reading/writing, record persistence, error handling, and integrated application design.',
      exerciseFocus: [
        'Write text data to a file and read it back line-by-line',
        'Append student/employee records to a persistent file stream',
        'Search for a record in a file by ID and display details',
        'Complete menu-driven mini-project (e.g. Student Record Management System)',
      ],
      practicalActivities: [
        'Open file streams with fopen() and verify pointer non-null status',
        'Write structured records using fprintf() and read using fscanf()/fgets()',
        'Assemble functions, structures, and file I/O into a working mini-project',
      ],
      expectedOutcome: 'A complete, working, persistent mini-project application demonstrating end-to-end programming mastery.',
    },
  ];
}

// ============================================================================
// 4. GENERIC PROGRAMMING BLUEPRINTS (Language Agnostic, 0% C Contamination)
// ============================================================================

export function buildGenericProgrammingTheoryModules(lang: string, _level: LearnerLevel): ModuleBlueprint[] {
  const langName = lang || 'Programming';
  return [
    {
      moduleNumber: 1,
      title: `Foundations of Problem Solving & ${langName} Basics`,
      description: `Core computational thinking, algorithms, development environment, data types, variables, and input/output in ${langName}.`,
      sessionBlueprints: [
        {
          sessionNumber: 1,
          title: `Introduction to Computational Thinking and ${langName}`,
          objectives: [
            'Understand algorithmic problem solving and logic design.',
            `Examine the core features, syntax conventions, and execution lifecycle of ${langName}.`,
          ],
          topics: [
            {
              title: 'Problem-Solving & Algorithms',
              description: `Computational logic, problem decomposition, and introduction to ${langName}.`,
              subtopics: ['Algorithmic Thinking', 'Flowcharts and Pseudocode', `Core Features of ${langName}`, 'Environment Configuration'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 2,
          title: `${langName} Environment, Program Structure and Syntax`,
          objectives: [
            `Configure local development tools and inspect source code anatomy in ${langName}.`,
            'Understand code execution, syntax parsing, and program entry points.',
          ],
          topics: [
            {
              title: 'Program Structure & Tooling',
              description: `Source organization, standard libraries, and program execution in ${langName}.`,
              subtopics: ['Source File Organization', 'Program Entry Points', 'Language Tooling and Execution', 'Writing First Program'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 3,
          title: `Variables, Constants and Data Types in ${langName}`,
          objectives: [
            `Declare and manipulate fundamental data types and memory representations in ${langName}.`,
            'Differentiate primitive and composite representations, constants, and scope.',
          ],
          topics: [
            {
              title: 'Variables & Data Representations',
              description: 'Variable declaration, type system, naming conventions, and value immutability.',
              subtopics: ['Variable Declarations', 'Type System Fundamentals', 'Constants and Immutability', 'Memory Scope'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 4,
          title: `Operators, Expressions and Input/Output in ${langName}`,
          objectives: [
            `Execute formatted user input and output operations in ${langName}.`,
            'Evaluate arithmetic, relational, and logical operator expressions.',
          ],
          topics: [
            {
              title: 'Operators & User I/O',
              description: 'Input/output handling, operator evaluation, and expression precedence.',
              subtopics: ['Interactive User Input', 'Formatted Output Displays', 'Arithmetic and Relational Operators', 'Logical Operator Precedence'],
            },
          ],
          cloCode: 'CLO-2',
        },
      ],
    },
    {
      moduleNumber: 2,
      title: `Control Flow, Repetition & Modular Functions in ${langName}`,
      description: `Conditional branching, multi-way selection, iterative loops, functions, parameter passing, and return semantics in ${langName}.`,
      sessionBlueprints: [
        {
          sessionNumber: 5,
          title: `Conditional Branching and Decision Logic in ${langName}`,
          objectives: [
            'Construct multi-path decision structures using conditional logic.',
            'Implement multi-way selection and evaluate truth values dynamically.',
          ],
          topics: [
            {
              title: 'Conditional Branching',
              description: 'Decision structures, relational condition evaluation, and multi-way selection.',
              subtopics: ['Conditional Branching Logic', 'Nested Decision Structures', 'Multi-Way Selection', 'Ternary Conditional Expressions'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 6,
          title: `Iterative Loops and Sequence Processing in ${langName}`,
          objectives: [
            'Develop iterative execution routines using loop constructs.',
            'Manage loop termination, jump statements, and loop invariants.',
          ],
          topics: [
            {
              title: 'Iterative Loops',
              description: 'Loop constructs, sequence iteration, and loop control mechanisms.',
              subtopics: ['Loop Constructs', 'Bounded and Unbounded Iteration', 'Loop Flow Control (Break & Continue)', 'Termination Analysis'],
            },
          ],
          cloCode: 'CLO-2',
        },
        {
          sessionNumber: 7,
          title: `Algorithmic Problem Solving and Iterative Patterns in ${langName}`,
          objectives: [
            'Formulate iterative algorithms for numerical sequences and pattern logic.',
            'Trace code systematically with dry runs to detect logic errors.',
          ],
          topics: [
            {
              title: 'Iterative Algorithms & Patterns',
              description: 'Pattern generation, mathematical series computation, and algorithm tracing.',
              subtopics: ['Nested Iteration Logic', 'Pattern Printing Patterns', 'Mathematical Series Computations', 'Systematic Dry Runs'],
            },
          ],
          cloCode: 'CLO-1',
        },
        {
          sessionNumber: 8,
          title: `Modular Functions, Parameters and Scope in ${langName}`,
          objectives: [
            'Decompose software into modular, reusable user-defined functions.',
            'Examine parameter passing conventions, return values, and variable lifetimes.',
          ],
          topics: [
            {
              title: 'Functions & Modularity',
              description: 'Function declarations, arguments, return types, and lexical scope.',
              subtopics: ['Function Declaration Syntax', 'Parameter Passing Mechanisms', 'Return Values and Tuples', 'Variable Scope and Lifetime'],
            },
          ],
          cloCode: 'CLO-3',
        },
      ],
    },
    {
      moduleNumber: 3,
      title: `Data Collections, Searching & Data Manipulation in ${langName}`,
      description: `Sequential collections, multidimensional data, searching algorithms, sorting techniques, and textual data processing.`,
      sessionBlueprints: [
        {
          sessionNumber: 9,
          title: `Sequential Collections and Arrays in ${langName}`,
          objectives: [
            'Manipulate indexed linear collections and arrays with boundary safety.',
            'Implement aggregate metrics (sum, average, min, max) across collections.',
          ],
          topics: [
            {
              title: 'Linear Collections',
              description: 'Collection creation, indexing, bounds safety, and traversal algorithms.',
              subtopics: ['Linear Collection Operations', 'Indexing and Bounds Verification', 'Collection Traversal', 'Aggregate Computations'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 10,
          title: `Text Processing and String Manipulation in ${langName}`,
          objectives: [
            'Process character sequences and string data using standard library functions.',
            'Implement text parsing, formatting, pattern searching, and validation.',
          ],
          topics: [
            {
              title: 'Text & String Operations',
              description: 'String manipulation, character encoding, substring extraction, and formatting.',
              subtopics: ['String Operations and Methods', 'Substring Search and Extraction', 'Text Cleansing and Trimming', 'String Formatting'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 11,
          title: `Searching and Sorting Algorithms in ${langName}`,
          objectives: [
            'Implement sequential linear search and binary search over ordered data.',
            'Apply comparative sorting algorithms and evaluate algorithmic complexity.',
          ],
          topics: [
            {
              title: 'Searching & Sorting',
              description: 'Search algorithms, comparative element ordering, and efficiency.',
              subtopics: ['Linear Search Algorithms', 'Binary Search on Ordered Collections', 'Comparative Sorting (Bubble/Selection)', 'Algorithmic Complexity Basics'],
            },
          ],
          cloCode: 'CLO-4',
        },
        {
          sessionNumber: 12,
          title: `Multidimensional Collections and Structured Mappings in ${langName}`,
          objectives: [
            'Manipulate nested 2D matrices and structured key-value mappings.',
            'Perform matrix operations and composite data aggregation.',
          ],
          topics: [
            {
              title: 'Multidimensional Data & Maps',
              description: 'Nested data structures, row-column grids, and associative maps.',
              subtopics: ['2D Grid and Matrix Operations', 'Associative Key-Value Data Structures', 'Nested Collection Traversal', 'Composite Data Aggregation'],
            },
          ],
          cloCode: 'CLO-4',
        },
      ],
    },
    {
      moduleNumber: 4,
      title: `Error Handling, File Persistence & Project Synthesis in ${langName}`,
      description: `Structured error handling, persistent file I/O operations, modular software architecture, and integrated project implementation.`,
      sessionBlueprints: [
        {
          sessionNumber: 13,
          title: `Exception Handling and Defensive Programming in ${langName}`,
          objectives: [
            'Implement robust error recovery routines using structured exception handling.',
            'Apply defensive programming practices to validate runtime inputs.',
          ],
          topics: [
            {
              title: 'Error Handling & Validation',
              description: 'Exception handling structures, input validation, and defensive practices.',
              subtopics: ['Structured Exception Handling', 'Error Catching and Recovery', 'Input Boundary Validation', 'Defensive Coding Standards'],
            },
          ],
          cloCode: 'CLO-6',
        },
        {
          sessionNumber: 14,
          title: `File Storage and Data Persistence in ${langName}`,
          objectives: [
            'Read and write persistent data files using standard file handling streams.',
            'Manage file resources safely and parse structured persistent records.',
          ],
          topics: [
            {
              title: 'File Persistence',
              description: 'File streams, safe resource handling, sequential I/O, and data persistence.',
              subtopics: ['File Stream Opening and Closing', 'Text File Reading and Writing', 'Safe Resource Management', 'Record Serialization & Parsing'],
            },
          ],
          cloCode: 'CLO-6',
        },
        {
          sessionNumber: 15,
          title: `Integrated ${langName} Application Synthesis and Project Showcase`,
          objectives: [
            'Synthesize functions, collections, error handling, and persistent storage into a unified application.',
            'Apply systematic debugging and test verification across the complete codebase.',
          ],
          topics: [
            {
              title: 'Project Architecture & Synthesis',
              description: 'Modular application design, end-to-end integration, and project demonstration.',
              subtopics: ['Modular Architecture Design', 'End-to-End Component Integration', 'Systematic Debugging and Testing', 'Capstone Application Demonstration'],
            },
          ],
          cloCode: 'CLO-6',
        },
      ],
    },
  ];
}

export function buildGenericProgrammingPracticalLabs(lang: string): PracticalLabBlueprint[] {
  const langName = lang || 'Programming';
  return [
    {
      labNumber: 1,
      labTitle: `Development Environment Setup & Basic I/O in ${langName}`,
      difficulty: 'BEGINNER',
      practicalObjective: `Configure development environment for ${langName}, implement basic console input/output, and execute fundamental calculations.`,
      implementationFocus: 'Environment verification, basic program structure, standard I/O, and arithmetic operators.',
      exerciseFocus: [
        'Personal bio display script',
        'Basic arithmetic operations and expression evaluation',
        'Geometric calculation program',
        'Unit conversion utility',
      ],
      practicalActivities: [
        `Verify ${langName} environment and tooling setup`,
        'Implement formatted console input and output operations',
        'Execute basic arithmetic calculations and verify results',
      ],
      expectedOutcome: `A verified local ${langName} environment executing basic interactive programs.`,
    },
    {
      labNumber: 2,
      labTitle: `Variables, Data Types & Expression Evaluation in ${langName}`,
      difficulty: 'EASY',
      practicalObjective: 'Manipulate variables, primitive data types, type conversions, and complex arithmetic expressions.',
      implementationFocus: 'Variable binding, type casting/conversion, formatted output, and expression evaluation.',
      exerciseFocus: [
        'Interactive profile builder reading multiple data types',
        'Currency converter with precision formatting',
        'Compound interest calculation script',
        'Type conversion and data validation routines',
      ],
      practicalActivities: [
        'Declare and utilize variables across multiple data types',
        'Format numbers and strings into structured tables',
        'Validate input data against required types',
      ],
      expectedOutcome: 'Interactive console programs correctly processing multi-type user data.',
    },
    {
      labNumber: 3,
      labTitle: `Conditional Branching & Menu-Driven Programs in ${langName}`,
      difficulty: 'EASY',
      practicalObjective: 'Implement conditional branching logic utilizing decision structures and multi-way selection.',
      implementationFocus: 'Relational/logical operators, multi-way decision trees, and input validation.',
      exerciseFocus: [
        'Odd/even and numeric range classifier',
        'Grade assignment based on percentage score',
        'Menu-driven arithmetic calculator',
        'Input validation for division by zero',
      ],
      practicalActivities: [
        'Construct decision trees and test condition paths',
        'Build menu-driven calculator with error checks',
        'Test boundary values across all conditional branches',
      ],
      expectedOutcome: 'Modular branching programs responding correctly to dynamic inputs.',
    },
    {
      labNumber: 4,
      labTitle: `Iterative Loops, Mathematical Series & Patterns in ${langName}`,
      difficulty: 'EASY',
      practicalObjective: 'Construct iterative loops for mathematical series calculations and nested geometric patterns.',
      implementationFocus: 'Loop constructs, termination conditions, loop control (break/continue), and nested iteration.',
      exerciseFocus: [
        'Sum of N numbers and factorial computation',
        'Fibonacci sequence generation',
        'Prime number check and range generator',
        'Nested loop star and number pattern output',
      ],
      practicalActivities: [
        'Trace loop variables and analyze boundary conditions',
        'Implement loop control jump statements to optimize execution',
        'Construct 2D geometric patterns using nested loops',
      ],
      expectedOutcome: 'Robust iterative programs handling both fixed and dynamic loop counts.',
    },
    {
      labNumber: 5,
      labTitle: `Modular Functions, Parameter Passing and Return Values in ${langName}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Decompose software into modular user-defined functions utilizing parameter passing and return values.',
      implementationFocus: 'Function definitions, parameter passing, return types, and variable scope.',
      exerciseFocus: [
        'Mathematical utility functions (power, factorial, gcd)',
        'Validation helper functions returning boolean status',
        'Function with multiple return values',
        'Recursive function for factorial and Fibonacci terms',
      ],
      practicalActivities: [
        'Define clean function signatures with strict parameter contracts',
        'Refactor monolithic code into cohesive modular functions',
        'Verify variable scope and isolate variable lifetimes',
      ],
      expectedOutcome: 'Well-structured modular code with clear functional separation.',
    },
    {
      labNumber: 6,
      labTitle: `Linear Collections, Searching & Data Aggregation in ${langName}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Allocate and manipulate linear array/list collections, compute statistics, and implement search.',
      implementationFocus: 'Collection indexing, boundary safety, linear traversal, and sequential search.',
      exerciseFocus: [
        'Collection input, average, min, and max computations',
        'Frequency count and duplicate elimination',
        'Linear search returning element index or not-found status',
        'Collection reversal and element swapping',
      ],
      practicalActivities: [
        'Instantiate and populate linear collections from user input',
        'Traverse collections and compute aggregate statistics',
        'Handle collection boundary checks defensively',
      ],
      expectedOutcome: 'Collection programs demonstrating correct indexing and search execution.',
    },
    {
      labNumber: 7,
      labTitle: `Multidimensional Collections & Sorting Algorithms in ${langName}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Manipulate 2D grid/matrix collections and implement comparative sorting algorithms.',
      implementationFocus: 'Nested loops for row-column indexing, matrix arithmetic, and bubble sort.',
      exerciseFocus: [
        'Matrix addition and scalar multiplication',
        'Matrix transpose and diagonal summation',
        'Comparative bubble sort implementation on numeric collection',
        'Binary search on ordered collection',
      ],
      practicalActivities: [
        'Implement nested loop input/output formatting for 2D grids',
        'Validate dimensional compatibility prior to matrix arithmetic',
        'Trace and implement comparative element swapping',
      ],
      expectedOutcome: 'Working matrix algebra and sorted collection transformations.',
    },
    {
      labNumber: 8,
      labTitle: `Textual Data Processing & String Algorithms in ${langName}`,
      difficulty: 'INTERMEDIATE',
      practicalObjective: 'Process textual data, extract substrings, validate formatting, and implement custom text algorithms.',
      implementationFocus: 'String traversal, immutability/mutability, string library methods, and parsing.',
      exerciseFocus: [
        'String reversal and palindrome verification',
        'Word and character frequency counter',
        'Sub-string search and replacement routine',
        'Email or identifier format validator',
      ],
      practicalActivities: [
        'Read multi-word string inputs and strip whitespace',
        'Implement character-by-character string transformations',
        'Parse delimited strings into distinct data fields',
      ],
      expectedOutcome: 'Text processing programs handling string data safely and efficiently.',
    },
    {
      labNumber: 9,
      labTitle: `Structured Data Models & Composite Records in ${langName}`,
      difficulty: 'ADVANCED',
      practicalObjective: 'Design structured composite records or classes with member encapsulation and state management.',
      implementationFocus: 'Record/class definitions, field access, validation methods, and collection of records.',
      exerciseFocus: [
        'Student record entity (id, name, score) with evaluation methods',
        'Account record entity with transaction methods',
        'Collection of records with search and filter operations',
        'Formatting structured records for display',
      ],
      practicalActivities: [
        'Define structured models representing domain entities',
        'Instantiate multiple records and manage independent state',
        'Enforce business validation rules inside record methods',
      ],
      expectedOutcome: 'Structured data models capturing domain requirements cleanly.',
    },
    {
      labNumber: 10,
      labTitle: `Persistent File Storage & Integrated Mini-Project in ${langName}`,
      difficulty: 'ADVANCED',
      practicalObjective: `Implement persistent file I/O operations and assemble an integrated menu-driven application in ${langName}.`,
      implementationFocus: 'File opening/closing, reading/writing records, exception handling, and project synthesis.',
      exerciseFocus: [
        'Write records to persistent text file',
        'Read records line-by-line and populate in-memory collections',
        'Search and update records within file storage',
        'Complete menu-driven Record Management System mini-project',
      ],
      practicalActivities: [
        'Implement safe file resource opening, reading, writing, and closing',
        'Wrap critical operations in structured exception handling',
        'Assemble functions, data structures, and file I/O into a working mini-project',
      ],
      expectedOutcome: `A complete, working, persistent mini-project application demonstrating end-to-end ${langName} mastery.`,
    },
  ];
}
