import { describe, it, expect } from 'vitest';
import { analyzeSubjectDomain } from '@/lib/curriculum/domain-analyzer';
import { deriveSubjectUnderstanding } from '@/lib/curriculum/subject-understanding';
import { validateDomainRelevance } from '@/lib/curriculum/domain-relevance-validator';
import { generateMockCurriculumTree } from '@/lib/dev/demo-store';

describe('Phase 4A Remediation 5 — Universal Subject-Aware Curriculum Engine', () => {
  describe('1. Universal Subject Understanding (deriveSubjectUnderstanding & analyzeSubjectDomain)', () => {
    it('analyzes "French for Beginners" with authentic language acquisition concepts', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'French for Beginners',
        department: 'Department of Foreign Languages',
        degree: 'Bachelor of Arts',
        academicYear: 1,
        semester: 1,
      });

      expect(blueprint.domainCategory).toBe('LANGUAGE_LEARNING');
      expect(blueprint.subjectType).toBe('LANGUAGE_LEARNING');
      expect(blueprint.isProgramming).toBe(false);

      const allSessionTitles = blueprint.theoryModuleBlueprints
        .flatMap((m) => m.sessionBlueprints.map((s) => s.title.toLowerCase()));

      expect(allSessionTitles.some((t) => t.includes('alphabet') || t.includes('pronunciation'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('greeting') || t.includes('salutation'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('number') || t.includes('counting'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('calendar') || t.includes('date'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('avoir') || t.includes('age'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('article') || t.includes('gender'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('être') || t.includes('to be'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('-er verb') || t.includes('parler'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('café') || t.includes('restaurant') || t.includes('food'))).toBe(true);

      const fullBlueprintText = JSON.stringify(blueprint.theoryModuleBlueprints).toLowerCase();
      expect(fullBlueprintText).not.toContain('operating models');
      expect(fullBlueprintText).not.toContain('component classification');
      expect(fullBlueprintText).not.toContain('interaction workflows');
      expect(fullBlueprintText).not.toContain('process models');
      expect(fullBlueprintText).not.toContain('baseline standards');
      expect(fullBlueprintText).not.toContain('definitions and scope');

      expect(fullBlueprintText).not.toContain('compiler');
      expect(fullBlueprintText).not.toContain('malloc');
      expect(fullBlueprintText).not.toContain('database schema');
      expect(fullBlueprintText).not.toContain('rest api');

      expect(blueprint.practicalLabBlueprints.length).toBe(10);
      const labTitles = blueprint.practicalLabBlueprints.map((l) => l.labTitle.toLowerCase());
      expect(labTitles.some((l) => l.includes('pronunciation') || l.includes('phonetic'))).toBe(true);
      expect(labTitles.some((l) => l.includes('café') || l.includes('restaurant'))).toBe(true);
    });

    it('analyzes "Digital Photography for Beginners" with authentic photography concepts', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Digital Photography for Beginners',
        department: 'School of Visual Arts',
        degree: 'Bachelor of Fine Arts',
        academicYear: 1,
        semester: 1,
      });

      expect(blueprint.domainCategory).toBe('ARTS_MEDIA');
      expect(blueprint.subjectType).toBe('ARTS');
      expect(blueprint.isProgramming).toBe(false);

      const allSessionTitles = blueprint.theoryModuleBlueprints
        .flatMap((m) => m.sessionBlueprints.map((s) => s.title.toLowerCase()));

      expect(allSessionTitles.some((t) => t.includes('camera') || t.includes('sensor'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('aperture') || t.includes('depth of field'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('shutter') || t.includes('motion'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('iso') || t.includes('noise'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('focal length') || t.includes('lens'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('composition') || t.includes('rule of thirds'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('light') || t.includes('reflector'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('raw') || t.includes('color grading'))).toBe(true);
      expect(allSessionTitles.some((t) => t.includes('portfolio') || t.includes('exhibition'))).toBe(true);

      expect(blueprint.practicalLabBlueprints.length).toBe(10);
      const labTitles = blueprint.practicalLabBlueprints.map((l) => l.labTitle.toLowerCase());
      expect(labTitles.some((l) => l.includes('aperture') || l.includes('depth of field'))).toBe(true);
      expect(labTitles.some((l) => l.includes('shutter') || l.includes('motion'))).toBe(true);
      expect(labTitles.some((l) => l.includes('portfolio') || l.includes('exhibition'))).toBe(true);

      const fullBlueprintText = JSON.stringify(blueprint.theoryModuleBlueprints).toLowerCase();
      expect(fullBlueprintText).not.toContain('compiler');
      expect(fullBlueprintText).not.toContain('database schema');
      expect(fullBlueprintText).not.toContain('operating models');
    });

    it('analyzes completely arbitrary subject "Cognitive Neuroscience & Brain Plasticity" cleanly', () => {
      const blueprint = analyzeSubjectDomain({
        subjectName: 'Cognitive Neuroscience & Brain Plasticity',
        department: 'Psychology & Life Sciences',
        degree: 'BSc Neuroscience',
      });

      expect(blueprint.courseTitle).toBe('Cognitive Neuroscience & Brain Plasticity');
      expect(blueprint.theoryModuleBlueprints.length).toBe(4);
      expect(blueprint.courseLearningOutcomes.length).toBeGreaterThanOrEqual(4);

      const text = JSON.stringify(blueprint.theoryModuleBlueprints).toLowerCase();
      expect(text).not.toContain('operating models');
      expect(text).not.toContain('component classification');
      expect(text).not.toContain('interaction workflows');
      expect(text).not.toContain('process models');
      expect(text).not.toContain('baseline standards');
      expect(text).not.toContain('definitions and scope');
    });
  });

  describe('2. Dynamic Mock Curriculum Generation (generateMockCurriculumTree)', () => {
    it('generates 15 authentic theory sessions for French for Beginners', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'French for Beginners',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      expect(tree.totalSessions).toBe(15);
      expect(tree.totalHours).toBe(15);
      expect(tree.hoursPerSession).toBe(1.0);

      const allSessions = tree.modules.flatMap((m) => m.sessions);
      expect(allSessions.length).toBe(15);

      const titles = allSessions.map((s) => s.title.toLowerCase());
      expect(titles.some((t) => t.includes('alphabet') || t.includes('pronunciation'))).toBe(true);
      expect(titles.some((t) => t.includes('greetings') || t.includes('salutations'))).toBe(true);
      expect(titles.some((t) => t.includes('numbers'))).toBe(true);
      expect(titles.some((t) => t.includes('calendar') || t.includes('dates'))).toBe(true);
      expect(titles.some((t) => t.includes('avoir'))).toBe(true);
      expect(titles.some((t) => t.includes('être'))).toBe(true);

      allSessions.forEach((s) => {
        expect(s.cloAlignment && s.cloAlignment.length > 0).toBe(true);
        expect(s.learningObjectives.length).toBeGreaterThanOrEqual(2);
      });
    });

    it('generates 10 authentic practical lab sessions for Digital Photography for Beginners', () => {
      const tree = generateMockCurriculumTree({
        courseTitle: 'Digital Photography for Beginners',
        trackType: 'PRACTICAL',
        sessionCount: 10,
        hoursPerSession: 2.0,
      });

      expect(tree.totalSessions).toBe(10);
      expect(tree.totalHours).toBe(20);
      expect(tree.hoursPerSession).toBe(2.0);

      const allSessions = tree.modules.flatMap((m) => m.sessions);
      expect(allSessions.length).toBe(10);

      const titles = allSessions.map((s) => s.title.toLowerCase());
      expect(titles.some((t) => t.includes('camera'))).toBe(true);
      expect(titles.some((t) => t.includes('aperture') || t.includes('depth of field'))).toBe(true);
      expect(titles.some((t) => t.includes('shutter'))).toBe(true);
      expect(titles.some((t) => t.includes('portfolio') || t.includes('exhibition'))).toBe(true);
    });
  });

  describe('3. Domain Relevance Validator with Cross-Domain Protection', () => {
    it('passes authentic French for Beginners curriculum with zero errors', () => {
      const blueprint = analyzeSubjectDomain({ subjectName: 'French for Beginners' });
      const tree = generateMockCurriculumTree({
        courseTitle: 'French for Beginners',
        trackType: 'THEORY',
        sessionCount: 15,
        hoursPerSession: 1.0,
      });

      const result = validateDomainRelevance(tree, blueprint, 'THEORY');
      expect(result.valid).toBe(true);
      const errors = result.findings.filter((f) => f.severity === 'ERROR');
      expect(errors.length).toBe(0);
    });

    it('flags generic academic filler and computing contamination in French as ERROR', () => {
      const blueprint = analyzeSubjectDomain({ subjectName: 'French for Beginners' });
      const badTree = {
        courseTitle: 'French for Beginners',
        trackType: 'THEORY' as const,
        totalSessions: 1,
        totalHours: 1,
        hoursPerSession: 1,
        courseLearningOutcomes: [],
        modules: [
          {
            moduleNumber: 1,
            title: 'Module 1: Operating Models',
            estimatedHours: 1,
            sequenceOrder: 1,
            sessions: [
              {
                sessionNumber: 1,
                title: 'Definitions and Scope in French for Beginners',
                sessionType: 'THEORY' as const,
                durationHours: 1,
                sequenceOrder: 1,
                prerequisites: [],
                learningObjectives: ['Analyze component classification and interaction workflows.'],
                topics: [{ topicNumber: 1, sequenceOrder: 1, subtopics: [], title: 'Process Models', description: 'Compiler and database schema integration' }],
              },
            ],
          },
        ],
      };

      const result = validateDomainRelevance(badTree, blueprint, 'THEORY');
      expect(result.valid).toBe(false);
      const errorFindings = result.findings.filter((f) => f.severity === 'ERROR');
      expect(errorFindings.length).toBeGreaterThanOrEqual(3);
    });
  });
});
