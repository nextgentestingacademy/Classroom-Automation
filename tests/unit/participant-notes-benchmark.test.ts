import { describe, it, expect } from 'vitest';
import { validateParticipantNotesDeterministically } from '@/lib/participant-notes/deterministic-validator';
import {
  generateParticipantNotesMarkdown,
  generateParticipantNotesHtml,
  packageParticipantNotesDocument,
} from '@/lib/participant-notes/document-packager';
import type {
  TheoryParticipantNotesTree,
  PracticalParticipantNotesTree,
} from '@/lib/participant-notes/types';

describe('Participant Notes Benchmark Fixtures (7 Canonical Subject Archetypes)', () => {
  // Archetype 1: Python Programming Theory
  it('Benchmark 1: Python Programming Theory (Generators & Async IO Concurrency)', () => {
    const notes: TheoryParticipantNotesTree = {
      sessionNumber: 5,
      sessionTitle: 'Python 3.12 Generators & Async IO Concurrency',
      sessionType: 'THEORY',
      learningObjectives: [
        'Master Python generator functions and lazy iteration.',
        'Understand async/await coroutines and event loop mechanics.',
        'Implement structured concurrency with asyncio.TaskGroup.',
      ],
      sections: [
        {
          sectionNumber: 1,
          title: 'Generators and Cooperative Multitasking',
          summary: 'Generators yield execution control without destroying stack frames, consuming constant O(1) memory.',
          keyConcepts: [
            {
              concept: 'Generator Function',
              definition: 'A function that contains the yield statement and produces an iterator when invoked.',
              explanation: 'State is preserved between successive next() calls.',
              examples: ['def log_stream(): while True: yield readline()'],
            },
          ],
          boardWorkSummary: 'Stack frame comparison: Standard function return vs generator frame yield.',
          commonMisconceptions: ['Thinking yield spawns a new operating system thread.'],
          takeaways: ['Use generators when processing large data streams to preserve memory.'],
        },
        {
          sectionNumber: 2,
          title: 'Structured Concurrency with TaskGroups',
          summary: 'Python 3.12 introduces TaskGroups to manage asynchronous task lifecycles safely.',
          keyConcepts: [
            {
              concept: 'TaskGroup',
              definition: 'An asynchronous context manager that groups related concurrent coroutines.',
              explanation: 'Cancels remaining siblings automatically if one task raises an unhandled exception.',
              examples: ['async with asyncio.TaskGroup() as tg: tg.create_task(...)'],
            },
          ],
          boardWorkSummary: 'Exception propagation tree in TaskGroup.',
          commonMisconceptions: ['Using asyncio.gather when exception resilience is mandatory.'],
          takeaways: ['Prefer TaskGroups over loose create_task calls.'],
        },
      ],
      sessionRecap: 'We studied memory-efficient generation and structured asynchronous concurrency in Python 3.12.',
      keyTakeaways: [
        'Generators enable O(1) memory consumption for unbounded streams.',
        'TaskGroups eliminate orphaned tasks in concurrent workflows.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 5,
      expectedSessionTitle: 'Python 3.12 Generators & Async IO Concurrency',
      expectedSessionType: 'THEORY',
      expectedLearningObjectives: ['Master Python generator functions and lazy iteration.'],
    });

    expect(det.valid).toBe(true);
    expect(det.errors).toHaveLength(0);

    const pkg = packageParticipantNotesDocument({
      notes,
      subjectName: 'Advanced Python Engineering',
      subjectCode: 'CS-402',
      versionNumber: '1.0',
      format: 'MARKDOWN',
    });

    expect(pkg.metadata.checksum).toHaveLength(64);
    expect(pkg.content).toContain('Generators and Cooperative Multitasking');
  });

  // Archetype 2: C Programming Practical
  it('Benchmark 2: C Programming Practical (Dynamic Memory & Pointer Arithmetic)', () => {
    const notes: PracticalParticipantNotesTree = {
      sessionNumber: 3,
      sessionTitle: 'Dynamic Memory & Pointer Arithmetic in C17',
      sessionType: 'PRACTICAL',
      practicalAssessmentType: 'PROGRAMMING',
      learningObjectives: [
        'Allocate and free heap memory safely with malloc, calloc, and free.',
        'Perform byte-level pointer arithmetic across contiguous buffers.',
        'Detect memory leaks and buffer overruns using Valgrind.',
      ],
      prerequisites: ['GCC 13+ or Clang 16+', 'Linux/POSIX environment', 'Make build system'],
      requiredToolsAndPlatforms: [
        { name: 'GCC', version: '13.2.0', purpose: 'C17 compiler with address sanitizer' },
        { name: 'Valgrind', version: '3.22.0', purpose: 'Heap memory leak detection' },
      ],
      setupInstructions: [
        'Install build-essential and valgrind on Ubuntu/Debian: sudo apt install build-essential valgrind',
        'Verify compiler: gcc --version',
      ],
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'Heap Allocation and Pointer Traversal',
          description: 'Allocate an array of integers on the heap and traverse it using pointer increments.',
          stepByStepProcedure: [
            'Allocate memory with malloc(n * sizeof(int)).',
            'Verify the pointer is not NULL before dereferencing.',
            'Populate values and release using free().',
          ],
          commandsOrCode: [
            {
              description: 'Memory allocation and pointer arithmetic in C',
              languageOrTool: 'c',
              codeOrCommand: `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *arr = malloc(5 * sizeof(int));\n    if (!arr) return 1;\n    for (int i = 0; i < 5; i++) *(arr + i) = (i + 1) * 10;\n    for (int i = 0; i < 5; i++) printf("%d ", *(arr + i));\n    printf("\\n");\n    free(arr);\n    return 0;\n}`,
              expectedOutput: '10 20 30 40 50',
            },
          ],
          verificationChecklist: [
            'Pointer NULL check is executed immediately after malloc.',
            'Every malloc invocation is paired with exactly one free.',
          ],
          troubleshootingTips: [
            'If Valgrind reports definitely lost, locate the allocation without a free.',
          ],
        },
      ],
      keyTakeaways: [
        'Always validate heap pointers against NULL before access.',
        'Pass -fsanitize=address during compilation for instant memory error diagnostics.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 3,
      expectedSessionTitle: 'Dynamic Memory & Pointer Arithmetic in C17',
      expectedSessionType: 'PRACTICAL',
      expectedLearningObjectives: ['Allocate and free heap memory safely with malloc, calloc, and free.'],
    });

    expect(det.valid).toBe(true);
    expect(det.errors).toHaveLength(0);

    const html = generateParticipantNotesHtml({
      notes,
      subjectName: 'Systems Programming in C',
      versionNumber: '1.0',
    });

    expect(html).toContain('Dynamic Memory & Pointer Arithmetic in C17');
    expect(html).toContain('Valgrind');
  });

  // Archetype 3: Computer Architecture Theory
  it('Benchmark 3: Computer Architecture Theory (Superscalar Pipelines & Branch Prediction)', () => {
    const notes: TheoryParticipantNotesTree = {
      sessionNumber: 8,
      sessionTitle: 'Superscalar Pipelines & Dynamic Branch Prediction',
      sessionType: 'THEORY',
      learningObjectives: [
        'Analyze structural, data, and control pipeline hazards.',
        'Compute CPI with branch penalties.',
        'Contrast 2-bit saturating counters with Tournament predictors.',
      ],
      sections: [
        {
          sectionNumber: 1,
          title: 'Pipeline Hazards and Forwarding Paths',
          summary: 'Data hazards occur when instructions read registers before earlier instructions complete writeback.',
          keyConcepts: [
            {
              concept: 'RAW Hazard',
              definition: 'Read-After-Write dependency where true data dependency causes pipeline stalls.',
              explanation: 'Mitigated by operand forwarding from EX/MEM stages.',
              formulas: ['CPI_effective = CPI_base + StallCycles_hazard'],
            },
          ],
          boardWorkSummary: 'Pipeline timing chart showing 5-stage MIPS pipeline stall cycles.',
          commonMisconceptions: ['Assuming hardware forwarding eliminates all load-use stalls.'],
          takeaways: ['Load-use hazards mandate at least one stall cycle unless code is rescheduled.'],
        },
      ],
      sessionRecap: 'We analyzed high-performance microarchitecture hazard mitigation techniques.',
      keyTakeaways: [
        'Hardware forwarding reduces RAW penalties.',
        'Accurate dynamic branch prediction sustains high instruction-level parallelism.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 8,
      expectedSessionTitle: 'Superscalar Pipelines & Dynamic Branch Prediction',
      expectedSessionType: 'THEORY',
      expectedLearningObjectives: ['Analyze structural, data, and control pipeline hazards.'],
    });

    expect(det.valid).toBe(true);
  });

  // Archetype 4: Cloud Infrastructure Practical
  it('Benchmark 4: Cloud Infrastructure Practical (Docker, Kubernetes & Terraform Deployment)', () => {
    const notes: PracticalParticipantNotesTree = {
      sessionNumber: 6,
      sessionTitle: 'Container Orchestration with Kubernetes and Helm',
      sessionType: 'PRACTICAL',
      practicalAssessmentType: 'NON_PROGRAMMING',
      learningObjectives: [
        'Build and containerize microservices using multi-stage Dockerfiles.',
        'Deploy resilient Pods and Services onto a local Kubernetes cluster.',
        'Manage application releases declaratively with Helm.',
      ],
      prerequisites: ['Docker Engine 24+', 'Minikube or Kind', 'kubectl 1.28+', 'Helm 3.12+'],
      requiredToolsAndPlatforms: [
        { name: 'kubectl', version: '1.28.0', purpose: 'Kubernetes API CLI' },
        { name: 'Minikube', version: '1.32.0', purpose: 'Local K8s cluster' },
      ],
      setupInstructions: [
        'Start Minikube: minikube start --cpus=2 --memory=4096',
        'Verify cluster health: kubectl cluster-info',
      ],
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_COMMAND',
          title: 'Deploying Deployment and NodePort Service',
          description: 'Apply declarative manifest and verify replica availability.',
          stepByStepProcedure: [
            'Create deployment.yaml manifest.',
            'Apply using kubectl apply -f deployment.yaml.',
            'Observe rollout status.',
          ],
          commandsOrCode: [
            {
              description: 'Apply deployment manifest',
              languageOrTool: 'bash',
              codeOrCommand: 'kubectl apply -f deployment.yaml && kubectl rollout status deployment/web-app',
              expectedOutput: 'deployment.apps/web-app created\ndeployment "web-app" successfully rolled out',
            },
          ],
          verificationChecklist: ['All 3 replicas report Running state in kubectl get pods.'],
          troubleshootingTips: ['Check kubectl describe pod for CrashLoopBackOff causes.'],
        },
      ],
      keyTakeaways: [
        'Declarative manifests preserve reproducible cluster state.',
        'Always configure liveness and readiness probes in production deployments.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 6,
      expectedSessionTitle: 'Container Orchestration with Kubernetes and Helm',
      expectedSessionType: 'PRACTICAL',
      expectedLearningObjectives: ['Build and containerize microservices using multi-stage Dockerfiles.'],
    });

    expect(det.valid).toBe(true);
  });

  // Archetype 5: Discrete Mathematics Theory
  it('Benchmark 5: Discrete Mathematics Theory (Proof Techniques & Graph Theory)', () => {
    const notes: TheoryParticipantNotesTree = {
      sessionNumber: 4,
      sessionTitle: 'Mathematical Induction & Graph Connectivity',
      sessionType: 'THEORY',
      learningObjectives: [
        'Construct rigorous proofs using the Principle of Mathematical Induction.',
        'Characterize Eulerian and Hamiltonian paths in connected graphs.',
      ],
      sections: [
        {
          sectionNumber: 1,
          title: 'Principle of Mathematical Induction (PMI)',
          summary: 'Establish truth for base case P(0), then prove that P(k) implies P(k+1).',
          keyConcepts: [
            {
              concept: 'Inductive Step',
              definition: 'Assuming the inductive hypothesis P(k) to prove statement P(k+1) holds.',
              explanation: 'Forms the domino effect proving validity across all natural numbers.',
              formulas: ['Base Case: P(1) is True', 'Inductive Hypothesis: P(k) => P(k+1)'],
            },
          ],
          boardWorkSummary: 'Geometric sum proof visualization.',
          commonMisconceptions: ['Forgetting to verify the base case before establishing the inductive step.'],
          takeaways: ['Induction requires both a valid base case and a sound inductive implication.'],
        },
      ],
      sessionRecap: 'We formalized inductive proofs and connected graph topologies.',
      keyTakeaways: ['Induction is foundational for proving algorithm correctness.'],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 4,
      expectedSessionTitle: 'Mathematical Induction & Graph Connectivity',
      expectedSessionType: 'THEORY',
      expectedLearningObjectives: ['Construct rigorous proofs using the Principle of Mathematical Induction.'],
    });

    expect(det.valid).toBe(true);
  });

  // Archetype 6: Embedded Systems Practical (Mixed Hardware/Software)
  it('Benchmark 6: Embedded Systems Practical (GPIO Control & FreeRTOS Tasks)', () => {
    const notes: PracticalParticipantNotesTree = {
      sessionNumber: 7,
      sessionTitle: 'RTOS Task Scheduling & GPIO Interrupts on ARM Cortex-M',
      sessionType: 'PRACTICAL',
      practicalAssessmentType: 'MIXED',
      learningObjectives: [
        'Configure STM32 GPIO registers for external edge-triggered interrupts.',
        'Create preemptive FreeRTOS tasks with distinct priority levels.',
        'Synchronize tasks using binary semaphores from ISR context.',
      ],
      prerequisites: ['STM32CubeIDE 1.14+', 'STM32F4 Discovery Board', 'ST-Link Driver'],
      requiredToolsAndPlatforms: [
        { name: 'STM32CubeIDE', version: '1.14.0', purpose: 'Cortex-M C/C++ IDE & GDB Debugger' },
        { name: 'FreeRTOS', version: '10.5.1', purpose: 'Real-time kernel' },
      ],
      setupInstructions: [
        'Open STM32CubeIDE and configure SYS tick to TIM1 for FreeRTOS timebase.',
        'Enable PA0 as EXTI0 interrupt on rising edge.',
      ],
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_COMMAND',
          title: 'Clock and Pin Configuration',
          description: 'Generate HAL initialization code with STM32CubeMX.',
          stepByStepProcedure: ['Set HSE to 8MHz crystal.', 'Generate code.'],
          commandsOrCode: [
            {
              description: 'Compile firmware with arm-none-eabi-gcc',
              languageOrTool: 'bash',
              codeOrCommand: 'make -j4',
              expectedOutput: 'Build Finished. 0 errors, 0 warnings.',
            },
          ],
          verificationChecklist: ['ELF binary generated in Debug folder.'],
        },
        {
          activityNumber: 2,
          activityType: 'PROGRAMMING',
          title: 'FreeRTOS Task and Semaphore Handler',
          description: 'Implement ISR deferred processing using xSemaphoreGiveFromISR.',
          stepByStepProcedure: [
            'Create binary semaphore in main.',
            'Give semaphore in EXTI0_IRQHandler.',
            'Block on semaphore in ledTask.',
          ],
          commandsOrCode: [
            {
              description: 'Deferred task interrupt handling',
              languageOrTool: 'c',
              codeOrCommand: `void vLedTask(void *pvParameters) {\n    for (;;) {\n        if (xSemaphoreTake(xButtonSem, portMAX_DELAY) == pdTRUE) {\n            HAL_GPIO_TogglePin(GPIOD, GPIO_PIN_12);\n        }\n    }\n}`,
              expectedOutput: 'Green LED toggles upon button press interrupt.',
            },
          ],
          verificationChecklist: ['portYIELD_FROM_ISR requested if higher priority task woken.'],
        },
      ],
      keyTakeaways: [
        'Never perform blocking delays inside an Interrupt Service Routine (ISR).',
        'Use binary or counting semaphores for ISR-to-Task handoffs.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 7,
      expectedSessionTitle: 'RTOS Task Scheduling & GPIO Interrupts on ARM Cortex-M',
      expectedSessionType: 'PRACTICAL',
      expectedLearningObjectives: ['Configure STM32 GPIO registers for external edge-triggered interrupts.'],
    });

    expect(det.valid).toBe(true);
  });

  // Archetype 7: Cybersecurity Practical
  it('Benchmark 7: Cybersecurity Practical (Network Reconnaissance & Vulnerability Assessment)', () => {
    const notes: PracticalParticipantNotesTree = {
      sessionNumber: 9,
      sessionTitle: 'Network Reconnaissance & Port Auditing with Nmap',
      sessionType: 'PRACTICAL',
      practicalAssessmentType: 'NON_PROGRAMMING',
      learningObjectives: [
        'Execute stealth SYN scans to enumerate open ports across target subnets.',
        'Fingerprint operating system versions and service banners.',
        'Evaluate NSE vulnerability detection scripts safely against authorized targets.',
      ],
      prerequisites: ['Kali Linux 2024.1 or Ubuntu with root access', 'Authorized sandbox lab network'],
      requiredToolsAndPlatforms: [
        { name: 'Nmap', version: '7.94', purpose: 'Network security scanner' },
        { name: 'Wireshark', version: '4.2.0', purpose: 'Packet capture analyzer' },
      ],
      setupInstructions: [
        'Ensure interface eth0 is attached to the isolated test network 192.168.56.0/24.',
        'Verify nmap installation: nmap --version',
      ],
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_COMMAND',
          title: 'Stealth SYN Scan and Version Detection',
          description: 'Perform -sS -sV audit against target 192.168.56.10.',
          stepByStepProcedure: [
            'Launch scan with root privileges.',
            'Inspect discovered ports and service versions.',
          ],
          commandsOrCode: [
            {
              description: 'Nmap stealth version scan',
              languageOrTool: 'bash',
              codeOrCommand: 'sudo nmap -sS -sV -p 22,80,443 192.168.56.10',
              expectedOutput: 'PORT    STATE SERVICE VERSION\n22/tcp  open  ssh     OpenSSH 8.9p1\n80/tcp  open  http    nginx 1.18.0\n443/tcp open  ssl/http nginx 1.18.0',
            },
          ],
          verificationChecklist: ['Service banners correspond to expected lab versions.'],
          troubleshootingTips: ['If host seems down, add -Pn to bypass ICMP echo filter.'],
        },
      ],
      keyTakeaways: [
        'Only scan networks and systems for which you have explicit written authorization.',
        'Stealth SYN scanning leaves half-open TCP handshakes to minimize logging overhead.',
      ],
    };

    const det = validateParticipantNotesDeterministically({
      notes,
      expectedSessionNumber: 9,
      expectedSessionTitle: 'Network Reconnaissance & Port Auditing with Nmap',
      expectedSessionType: 'PRACTICAL',
      expectedLearningObjectives: ['Execute stealth SYN scans to enumerate open ports across target subnets.'],
    });

    expect(det.valid).toBe(true);

    const markdown = generateParticipantNotesMarkdown({
      notes,
      subjectName: 'Ethical Hacking & Network Defense',
      versionNumber: '1.0',
    });

    expect(markdown).toContain('Network Reconnaissance & Port Auditing with Nmap');
    expect(markdown).toContain('sudo nmap -sS -sV -p 22,80,443');
  });
});
