import { describe, it, expect, afterEach } from 'vitest';
import { setTestAiMockProvider, aiClient } from '@/lib/ai/client';
import { presenterScriptPrompt } from '@/lib/ai/prompts/presenter-script';
import { practicalProgrammingPrompt } from '@/lib/ai/prompts/practical-programming';
import { practicalNonProgrammingPrompt } from '@/lib/ai/prompts/practical-non-programming';
import { practicalMixedPrompt } from '@/lib/ai/prompts/practical-mixed';
import { validateSessionContentDeterministically } from '@/lib/session-content/deterministic-validator';
import type {
  TheorySessionContentTree,
  PracticalSessionContentTree,
} from '@/lib/session-content/types';

describe('Session Content Benchmark Fixtures (7 Canonical Archetypes)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  // Archetype 1: Python Programming Theory
  it('Benchmark 1: Python Programming Theory (Python 3.12 Generators & Async IO)', async () => {
    const mockOutput: TheorySessionContentTree = {
      sessionType: 'THEORY',
      sessionNumber: 5,
      sessionTitle: 'Python 3.12 Generators & Async IO Concurrency',
      durationHours: 1.5,
      totalPlannedMinutes: 90,
      targetWordCount: 11700,
      learningObjectivesCovered: ['Master Python generator functions and async event loops'],
      topicsCovered: ['Generator expressions', 'yield from', 'async def', 'Task groups'],
      sections: [
        {
          sectionNumber: 1,
          sectionType: 'OPENING',
          title: 'Hook: Cooperative Multitasking',
          estimatedMinutes: 10,
          spokenScript: 'Good morning. When you iterate through a massive 10-gigabyte log file in Python, reading everything into memory will immediately crash your server. Today we learn how generators and async coroutines yield control cooperatively.',
          instructorPrompts: ['What is the memory footprint of a Python generator regardless of sequence size?'],
          expectedResponses: ['Constant O(1) memory because values are computed on-demand.'],
          misconceptions: [
            {
              misconception: 'yield creates a new operating system thread.',
              correction: 'yield pauses stack state in the same thread.',
            },
          ],
          boardWork: 'Function vs Generator Stack Frame comparison.',
          sequenceOrder: 1,
        },
        {
          sectionNumber: 2,
          sectionType: 'CONCEPT_EXPLANATION',
          title: 'Generator Mechanics and TaskGroups in Python 3.12',
          estimatedMinutes: 50,
          spokenScript: 'In Python 3.12, TaskGroups provide structured concurrency. Let us examine how an exception in one concurrent task cancels siblings automatically.',
          instructorPrompts: ['How does asyncio.TaskGroup differ from asyncio.gather?'],
          expectedResponses: ['TaskGroup ensures no orphan tasks leak when one fails.'],
          misconceptions: [],
          boardWork: 'async with asyncio.TaskGroup() as tg:\n  tg.create_task(...)',
          sequenceOrder: 2,
        },
        {
          sectionNumber: 3,
          sectionType: 'RECAP',
          title: 'Summary & Diagnostic Check',
          estimatedMinutes: 30,
          spokenScript: 'To recap: Use yield when streaming sequences. Use async TaskGroups when managing concurrent IO calls.',
          instructorPrompts: [],
          expectedResponses: [],
          misconceptions: [],
          boardWork: null,
          sequenceOrder: 3,
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(presenterScriptPrompt, {
      subjectName: 'Advanced Python Engineering',
      sessionNumber: 5,
      sessionTitle: 'Python 3.12 Generators & Async IO Concurrency',
      durationHours: 1.5,
      learningObjectives: ['Master Python generator functions and async event loops'],
      topics: [{ topicNumber: 1, title: 'Generators', subtopics: ['yield', 'TaskGroup'] }],
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 5,
      expectedDurationHours: 1.5,
    });

    expect(det.valid).toBe(true);
    expect(result.data.sections[0].spokenScript).toContain('Good morning');
  });

  // Archetype 2: C Programming Practical
  it('Benchmark 2: C Programming Practical (C17 Dynamic Memory & Pointers)', async () => {
    const mockOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 3,
      sessionTitle: 'Dynamic Memory & Pointer Arithmetic in C17',
      practicalType: 'PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Allocate, resize, and free heap buffers safely'],
      topicsCovered: ['malloc', 'realloc', 'free', 'Valgrind'],
      programmingLanguage: 'C',
      languageVersion: 'C17',
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'Dynamic Int Buffer',
          objective: 'Implement dynamic buffer with zero memory leaks',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'Dynamic Array with Valgrind Cleanliness',
              problemStatement: 'Write a C17 program allocating memory on heap and freeing it.',
              learningObjective: 'Heap allocation safety',
              expectedOutput: 'Buffer elements: 1 2 3 4',
              code: `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *buf = malloc(4 * sizeof(int));\n    if (!buf) return 1;\n    for(int i=0; i<4; i++) buf[i] = i + 1;\n    for(int i=0; i<4; i++) printf("%d ", buf[i]);\n    printf("\\n");\n    free(buf);\n    return 0;\n}`,
              lineByLineWalkthrough: [{ lines: '4', explanation: 'Allocates memory on heap' }],
              commonErrors: [{ mistake: 'Double free', explanation: 'Freeing pointer twice', fix: 'Set to NULL after free' }],
            },
          ],
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(practicalProgrammingPrompt, {
      subjectName: 'Systems Programming',
      sessionNumber: 3,
      sessionTitle: 'Dynamic Memory & Pointer Arithmetic in C17',
      durationHours: 2.0,
      learningObjectives: ['Allocate, resize, and free heap buffers safely'],
      topics: [{ topicNumber: 1, title: 'Heap buffers', subtopics: ['malloc', 'free'] }],
      programmingLanguage: 'C',
      languageVersion: 'C17',
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 3,
      expectedDurationHours: 2.0,
      expectedProgrammingLanguage: 'C',
    });

    expect(det.valid).toBe(true);
    expect(result.data.activities[0].problems![0].code).toContain('#include <stdlib.h>');
  });

  // Archetype 3: Database / SQL Practical
  it('Benchmark 3: Database / SQL Practical (PostgreSQL 16 Indexing & EXPLAIN ANALYZE)', async () => {
    const mockOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 4,
      sessionTitle: 'PostgreSQL 16 Query Plan Tuning',
      practicalType: 'PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Evaluate query execution plans with EXPLAIN ANALYZE'],
      topicsCovered: ['B-Tree Indexing', 'Sequential Scan vs Index Scan'],
      programmingLanguage: 'SQL',
      languageVersion: 'PostgreSQL 16',
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'Query Plan Optimization Lab',
          objective: 'Convert a slow sequential scan into an index-only scan',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'Covering Index Optimization',
              problemStatement: 'Create table accounts, populate rows, and create covering index.',
              learningObjective: 'Index-only scans',
              expectedOutput: 'Index Only Scan using idx_accounts_covering on accounts',
              code: `CREATE TABLE accounts (id SERIAL PRIMARY KEY, email VARCHAR(255), balance NUMERIC);\nCREATE INDEX idx_accounts_covering ON accounts(email) INCLUDE (balance);\nEXPLAIN ANALYZE SELECT email, balance FROM accounts WHERE email = 'test@example.com';`,
              lineByLineWalkthrough: [{ lines: '2', explanation: 'Creates covering index including payload column' }],
              commonErrors: [],
            },
          ],
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(practicalProgrammingPrompt, {
      subjectName: 'Relational Database Engineering',
      sessionNumber: 4,
      sessionTitle: 'PostgreSQL 16 Query Plan Tuning',
      durationHours: 2.0,
      learningObjectives: ['Evaluate query execution plans with EXPLAIN ANALYZE'],
      topics: [{ topicNumber: 1, title: 'Indexing', subtopics: ['INCLUDE', 'EXPLAIN'] }],
      programmingLanguage: 'SQL',
      languageVersion: 'PostgreSQL 16',
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 4,
      expectedDurationHours: 2.0,
      expectedProgrammingLanguage: 'SQL',
    });

    expect(det.valid).toBe(true);
    expect(result.data.activities[0].problems![0].code).toContain('EXPLAIN ANALYZE');
  });

  // Archetype 4: Computer Networks Packet Tracer Practical (Non-Programming)
  it('Benchmark 4: Computer Networks Packet Tracer Practical (Cisco Packet Tracer 8.2 OSPF)', async () => {
    const mockOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 6,
      sessionTitle: 'OSPF Dynamic Routing Simulation',
      practicalType: 'NON_PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Configure single-area OSPFv2 on Cisco routers'],
      topicsCovered: ['OSPF Area 0', 'Wildcard masks', 'Router-ID'],
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'OSPF Area 0 Network Convergence',
          objective: 'Configure OSPF routing process on Router 1 and Router 2',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          toolName: 'Cisco Packet Tracer',
          toolVersion: '8.2',
          setupInstructions: 'Open Packet Tracer. Connect Router1 to Router2 via GigabitEthernet 0/0.',
          stepByStepProcedure: [
            'router ospf 1',
            'router-id 1.1.1.1',
            'network 192.168.1.0 0.0.0.255 area 0',
          ],
          expectedResults: 'OSPF adjacency state reaches FULL. Routing table shows O routes.',
          validationChecklist: ['Adjacency reaches 2-WAY then FULL', 'show ip route ospf shows subnets'],
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(practicalNonProgrammingPrompt, {
      subjectName: 'Computer Networks Lab',
      sessionNumber: 6,
      sessionTitle: 'OSPF Dynamic Routing Simulation',
      durationHours: 2.0,
      learningObjectives: ['Configure single-area OSPFv2 on Cisco routers'],
      topics: [{ topicNumber: 1, title: 'OSPF', subtopics: ['Area 0'] }],
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2',
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 6,
      expectedDurationHours: 2.0,
      expectedToolPlatform: 'Cisco Packet Tracer',
    });

    expect(det.valid).toBe(true);
    expect(result.data.practicalType).toBe('NON_PROGRAMMING');
  });

  // Archetype 5: Software Engineering Non-Programming Practical (StarUML)
  it('Benchmark 5: Software Engineering Non-Programming Practical (StarUML Modeling)', async () => {
    const mockOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 5,
      sessionTitle: 'Architectural Component & Sequence Modeling',
      practicalType: 'NON_PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Model UML 2.5 Sequence and Component diagrams in StarUML'],
      topicsCovered: ['Lifelines', 'Synchronous messages', 'Component interfaces'],
      toolPlatform: 'StarUML',
      toolVersion: '5.1',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'Order Processing Sequence Diagram',
          objective: 'Model asynchronous order checkout workflow in StarUML',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          toolName: 'StarUML',
          toolVersion: '5.1',
          setupInstructions: 'Launch StarUML 5.1. Create a new UML Project and select Sequence Model.',
          stepByStepProcedure: [
            'Add Lifeline for Customer, OrderService, and PaymentGateway.',
            'Add synchronous message "createOrder()" from Customer to OrderService.',
            'Add asynchronous call "processPayment()" to PaymentGateway.',
          ],
          expectedResults: 'Valid UML 2.5 compliant diagram without dangling messages.',
          validationChecklist: ['All lifeline activations closed', 'Return messages dashed'],
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(practicalNonProgrammingPrompt, {
      subjectName: 'Software Engineering Laboratory',
      sessionNumber: 5,
      sessionTitle: 'Architectural Component & Sequence Modeling',
      durationHours: 2.0,
      learningObjectives: ['Model UML 2.5 Sequence and Component diagrams in StarUML'],
      topics: [{ topicNumber: 1, title: 'UML Modeling', subtopics: ['Sequence', 'Component'] }],
      toolPlatform: 'StarUML',
      toolVersion: '5.1',
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 5,
      expectedDurationHours: 2.0,
      expectedToolPlatform: 'StarUML',
    });

    expect(det.valid).toBe(true);
    expect(result.data.practicalType).toBe('NON_PROGRAMMING');
  });

  // Archetype 6: Mixed IoT Practical (Arduino C++ + Proteus)
  it('Benchmark 6: Mixed IoT Practical (Arduino C++ + Proteus 8 Simulation)', async () => {
    const mockOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 7,
      sessionTitle: 'ESP32 MQTT Telemetry Virtual Lab',
      practicalType: 'MIXED',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Build circuit in Proteus and upload Arduino C++ firmware'],
      topicsCovered: ['Virtual circuit schematic', 'MQTT publishing loop'],
      toolPlatform: 'Proteus 8',
      toolVersion: '8.15',
      programmingLanguage: 'C++',
      languageVersion: 'Arduino C++17',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'Proteus Circuit Layout',
          objective: 'Wire virtual ESP32 to DHT22 sensor and virtual terminal',
          estimatedMinutes: 50,
          sequenceOrder: 1,
          toolName: 'Proteus 8',
          setupInstructions: 'Place ESP32 module and connect GPIO 4 to sensor data pin.',
          stepByStepProcedure: ['Connect virtual terminal TX/RX to ESP32 UART0.'],
        },
        {
          activityNumber: 2,
          activityType: 'PROGRAMMING',
          title: 'MQTT Firmware Implementation',
          objective: 'Write non-blocking telemetry loop in C++',
          estimatedMinutes: 70,
          sequenceOrder: 2,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'ESP32 Sensor Telemetry Loop',
              problemStatement: 'Publish sensor readings to MQTT broker in Arduino C++.',
              learningObjective: 'PubSubClient telemetry',
              expectedOutput: 'Connected to WiFi. Published: {"temp": 22.4}',
              code: `#include <WiFi.h>\n#include <PubSubClient.h>\n\nWiFiClient espClient;\nPubSubClient client(espClient);\n\nvoid setup() {\n  Serial.begin(115200);\n  client.setServer("broker.hivemq.com", 1883);\n}\n\nvoid loop() {\n  if (client.connected()) client.publish("sensors/temp", "22.4");\n  delay(2000);\n}`,
              lineByLineWalkthrough: [{ lines: '1-2', explanation: 'Includes WiFi and MQTT libraries' }],
              commonErrors: [],
            },
          ],
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(practicalMixedPrompt, {
      subjectName: 'Internet of Things Systems',
      sessionNumber: 7,
      sessionTitle: 'ESP32 MQTT Telemetry Virtual Lab',
      durationHours: 2.0,
      learningObjectives: ['Build circuit in Proteus and upload Arduino C++ firmware'],
      topics: [{ topicNumber: 1, title: 'IoT Sensors', subtopics: ['DHT22', 'MQTT'] }],
      toolPlatform: 'Proteus 8',
      programmingLanguage: 'C++',
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 7,
      expectedDurationHours: 2.0,
    });

    expect(det.valid).toBe(true);
    expect(result.data.practicalType).toBe('MIXED');
    expect(result.data.activities[0].activityType).toBe('TOOL_NON_PROGRAMMING');
    expect(result.data.activities[1].activityType).toBe('PROGRAMMING');
  });

  // Archetype 7: Theory-Only Subject (Discrete Mathematics)
  it('Benchmark 7: Theory-Only Subject (Discrete Mathematics Graph Theory & Proofs)', async () => {
    const mockOutput: TheorySessionContentTree = {
      sessionType: 'THEORY',
      sessionNumber: 8,
      sessionTitle: 'Eulerian and Hamiltonian Graph Properties',
      durationHours: 1.0,
      totalPlannedMinutes: 60,
      targetWordCount: 7800,
      learningObjectivesCovered: ['Prove Euler theorem for connected planar graphs'],
      topicsCovered: ['Degree sums', 'Handshaking lemma', 'Euler tours'],
      sections: [
        {
          sectionNumber: 1,
          sectionType: 'OPENING',
          title: 'Königsberg Bridge Problem',
          estimatedMinutes: 10,
          spokenScript: 'In 1736, the citizens of Königsberg wondered if they could walk through the city crossing each of seven bridges exactly once. Leonhard Euler proved it was impossible.',
          instructorPrompts: ['Why did Euler reduce the bridges to vertices and edges?'],
          expectedResponses: ['Because landmass shape does not matter, only node connections and degree counts.'],
          misconceptions: [],
          boardWork: 'Seven bridges diagram mapped to 4 vertices.',
          sequenceOrder: 1,
        },
        {
          sectionNumber: 2,
          sectionType: 'CONCEPT_EXPLANATION',
          title: 'The Handshaking Lemma & Degree Parity Proof',
          estimatedMinutes: 35,
          spokenScript: 'Let us state the fundamental theorem: A connected graph has an Eulerian circuit if and only if every vertex has an even degree.',
          instructorPrompts: ['Can a graph have an odd number of vertices with odd degrees?'],
          expectedResponses: ['No, the sum of all vertex degrees must equal twice the number of edges, which is always even.'],
          misconceptions: [],
          boardWork: 'Sum deg(v) = 2 * |E|',
          sequenceOrder: 2,
        },
        {
          sectionNumber: 3,
          sectionType: 'CLOSING',
          title: 'Summary & Practice Problems',
          estimatedMinutes: 15,
          spokenScript: 'To wrap up: check vertex degrees first. If any degree is odd, no Eulerian circuit exists.',
          instructorPrompts: [],
          expectedResponses: [],
          misconceptions: [],
          boardWork: null,
          sequenceOrder: 3,
        },
      ],
    };

    setTestAiMockProvider(async () => mockOutput);

    const result = await aiClient.executePrompt(presenterScriptPrompt, {
      subjectName: 'Discrete Mathematics',
      sessionNumber: 8,
      sessionTitle: 'Eulerian and Hamiltonian Graph Properties',
      durationHours: 1.0,
      learningObjectives: ['Prove Euler theorem for connected planar graphs'],
      topics: [{ topicNumber: 1, title: 'Eulerian graphs', subtopics: ['Handshaking lemma'] }],
    });

    const det = validateSessionContentDeterministically({
      content: result.data,
      expectedSessionNumber: 8,
      expectedDurationHours: 1.0,
    });

    expect(det.valid).toBe(true);
    expect(result.data.sections).toHaveLength(3);
    expect(result.data.sections[0].spokenScript).toContain('Königsberg');
  });
});
