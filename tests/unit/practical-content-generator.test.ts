import { describe, it, expect, afterEach } from 'vitest';
import { setTestAiMockProvider, aiClient } from '@/lib/ai/client';
import { practicalProgrammingPrompt } from '@/lib/ai/prompts/practical-programming';
import { practicalNonProgrammingPrompt } from '@/lib/ai/prompts/practical-non-programming';
import { practicalMixedPrompt } from '@/lib/ai/prompts/practical-mixed';
import type { PracticalSessionContentTree } from '@/lib/session-content/types';

describe('Practical Content Generation (Phase 3)', () => {
  afterEach(() => {
    setTestAiMockProvider(null);
  });

  // 1. Programming Practical
  it('generates programming practical demonstrations with idiomatic code and walkthroughs', async () => {
    const mockProgOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 4,
      sessionTitle: 'Dynamic Memory Allocation in C',
      practicalType: 'PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Safely allocate and free heap memory with malloc and free'],
      topicsCovered: ['Heap allocation', 'Valgrind leak detection'],
      programmingLanguage: 'C',
      languageVersion: 'C17',
      activities: [
        {
          activityNumber: 1,
          activityType: 'PROGRAMMING',
          title: 'Heap Buffer Management and Leak Prevention',
          objective: 'Allocate dynamic integer array and detect memory leaks',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'Dynamic Array Resizing',
              problemStatement: 'Implement a dynamically resizable array in C17 using malloc, realloc, and free.',
              learningObjective: 'Master pointer reallocation safety',
              expectedOutput: 'Array capacity: 4\nElements: 10 20 30 40\nValgrind: 0 errors from 0 contexts',
              code: `#include <stdio.h>\n#include <stdlib.h>\n\nint main(void) {\n    int *arr = malloc(4 * sizeof(int));\n    if (!arr) return 1;\n    for (int i = 0; i < 4; i++) arr[i] = (i + 1) * 10;\n    for (int i = 0; i < 4; i++) printf("%d ", arr[i]);\n    printf("\\n");\n    free(arr);\n    return 0;\n}`,
              lineByLineWalkthrough: [
                { lines: '4-5', explanation: 'Allocates 16 bytes on heap and performs NULL check.' },
                { lines: '9', explanation: 'Releases allocated heap memory before program exit.' },
              ],
              commonErrors: [
                {
                  mistake: 'Failing to check return value of malloc for NULL',
                  explanation: 'Can cause immediate SIGSEGV on out-of-memory systems.',
                  fix: 'Always check if (!ptr) before dereferencing.',
                },
              ],
            },
          ],
        },
      ],
    };

    setTestAiMockProvider(async () => mockProgOutput);

    const result = await aiClient.executePrompt(practicalProgrammingPrompt, {
      subjectName: 'Systems Programming in C',
      subjectCode: 'CS-201',
      sessionNumber: 4,
      sessionTitle: 'Dynamic Memory Allocation in C',
      durationHours: 2.0,
      learningObjectives: ['Safely allocate and free heap memory with malloc and free'],
      topics: [
        {
          topicNumber: 1,
          title: 'Heap allocation',
          subtopics: ['malloc', 'free'],
        },
      ],
      programmingLanguage: 'C',
      languageVersion: 'C17',
    });

    expect(result.data.practicalType).toBe('PROGRAMMING');
    expect(result.data.programmingLanguage).toBe('C');
    expect(result.data.activities[0].problems![0].code).toContain('#include <stdlib.h>');
  });

  // 2. Non-Programming Practical
  it('generates non-programming practical lab procedures without code blocks', async () => {
    const mockNonProgOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 5,
      sessionTitle: 'Enterprise Network Subnetting Lab',
      practicalType: 'NON_PROGRAMMING',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Design VLSM subnets and deploy routers in Cisco Packet Tracer'],
      topicsCovered: ['VLSM', 'Router IOS Configuration'],
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'Multi-Router Topology Simulation',
          objective: 'Configure Cisco 2911 router interfaces with IP addresses and clock rates',
          estimatedMinutes: 120,
          sequenceOrder: 1,
          toolName: 'Cisco Packet Tracer',
          toolVersion: '8.2',
          setupInstructions: 'Launch Cisco Packet Tracer 8.2. Place two 2911 Routers and connect via Serial DTE cable.',
          stepByStepProcedure: [
            'Click on Router0 -> CLI tab.',
            'Enter privileged EXEC mode with "enable".',
            'Configure interface Serial0/0/0 with "ip address 10.0.0.1 255.255.255.252".',
            'Bring interface up with "no shutdown".',
          ],
          expectedResults: 'Serial interfaces transition to UP/UP state. ICMP echo request succeeds between routers.',
          troubleshootingGuide: [
            {
              problem: 'Interface stays in down/down status',
              solution: 'Verify cable connection is attached to Serial0/0/0 and issue "no shutdown" on both endpoints.',
            },
          ],
          validationChecklist: ['Both router interfaces UP', 'Successful ping across link'],
        },
      ],
    };

    setTestAiMockProvider(async () => mockNonProgOutput);

    const result = await aiClient.executePrompt(practicalNonProgrammingPrompt, {
      subjectName: 'Computer Networks',
      sessionNumber: 5,
      sessionTitle: 'Enterprise Network Subnetting Lab',
      durationHours: 2.0,
      learningObjectives: ['Design VLSM subnets and deploy routers in Cisco Packet Tracer'],
      topics: [
        {
          topicNumber: 1,
          title: 'VLSM',
          subtopics: ['Prefix length', 'Host addressing'],
        },
      ],
      toolPlatform: 'Cisco Packet Tracer',
      toolVersion: '8.2',
    });

    expect(result.data.practicalType).toBe('NON_PROGRAMMING');
    expect(result.data.toolPlatform).toBe('Cisco Packet Tracer');
    expect(result.data.activities[0].problems || []).toHaveLength(0);
    expect(result.data.activities[0].stepByStepProcedure).toHaveLength(4);
  });

  // 3. Mixed Practical
  it('generates mixed practical sessions with distinct tool simulation and programming activities', async () => {
    const mockMixedOutput: PracticalSessionContentTree = {
      sessionType: 'PRACTICAL',
      sessionNumber: 6,
      sessionTitle: 'Embedded IoT Sensor Telemetry Lab',
      practicalType: 'MIXED',
      durationHours: 2.0,
      totalPlannedMinutes: 120,
      learningObjectivesCovered: ['Wire virtual I2C sensor in Proteus and program Arduino firmware'],
      topicsCovered: ['I2C protocol', 'Arduino firmware'],
      toolPlatform: 'Proteus Design Suite',
      toolVersion: '8.15',
      programmingLanguage: 'C++',
      languageVersion: 'Arduino C++17',
      activities: [
        {
          activityNumber: 1,
          activityType: 'TOOL_NON_PROGRAMMING',
          title: 'Schematic Wireup and Virtual Logic Analyzer Setup',
          objective: 'Wire ATmega328P to BME280 temperature sensor on I2C bus',
          estimatedMinutes: 50,
          sequenceOrder: 1,
          toolName: 'Proteus Design Suite',
          setupInstructions: 'Open Proteus. Add Arduino Uno board component and I2C BME280 sensor.',
          stepByStepProcedure: [
            'Connect SDA pin (A4) to Sensor SDA line.',
            'Connect SCL pin (A5) to Sensor SCL line with 4.7k pull-up resistors.',
            'Attach Proteus I2C Virtual Protocol Analyzer to monitor bus packets.',
          ],
        },
        {
          activityNumber: 2,
          activityType: 'PROGRAMMING',
          title: 'Sensor Firmware & Serial Telemetry Code',
          objective: 'Write Arduino firmware to read sensor registers and output JSON telemetry',
          estimatedMinutes: 70,
          sequenceOrder: 2,
          problems: [
            {
              problemNumber: 1,
              difficulty: 'MEDIUM',
              title: 'I2C Register Polling Loop',
              problemStatement: 'Write an Arduino sketch to read raw temperature registers over I2C.',
              learningObjective: 'Master Wire.h I2C transactions',
              expectedOutput: '{"sensor": "BME280", "temp_c": 24.5, "status": "OK"}',
              code: `#include <Wire.h>\n\nvoid setup() {\n  Wire.begin();\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  Wire.beginTransmission(0x76);\n  Wire.write(0xFA);\n  Wire.endTransmission();\n  delay(1000);\n}`,
              lineByLineWalkthrough: [
                { lines: '1', explanation: 'Includes Wire library for I2C hardware peripheral.' },
              ],
              commonErrors: [],
            },
          ],
        },
      ],
    };

    setTestAiMockProvider(async () => mockMixedOutput);

    const result = await aiClient.executePrompt(practicalMixedPrompt, {
      subjectName: 'Embedded IoT Systems',
      sessionNumber: 6,
      sessionTitle: 'Embedded IoT Sensor Telemetry Lab',
      durationHours: 2.0,
      learningObjectives: ['Wire virtual I2C sensor in Proteus and program Arduino firmware'],
      topics: [
        {
          topicNumber: 1,
          title: 'I2C protocol',
          subtopics: ['Addressing', 'Registers'],
        },
      ],
      toolPlatform: 'Proteus Design Suite',
      programmingLanguage: 'C++',
    });

    expect(result.data.practicalType).toBe('MIXED');
    expect(result.data.activities).toHaveLength(2);
    expect(result.data.activities[0].activityType).toBe('TOOL_NON_PROGRAMMING');
    expect(result.data.activities[1].activityType).toBe('PROGRAMMING');
  });
});
