import fs from 'fs';
import path from 'path';
import postgres from 'postgres';
import { eq, inArray } from 'drizzle-orm';
import { db } from '../db';
import { getServerEnv, getClientEnv } from '../env';
import { institutes } from '../db/schema/institutes';
import { users } from '../db/schema/users';
import { subjects } from '../db/schema/subjects';
import { enrollments } from '../db/schema/enrollments';
import {
  curricula,
  curriculumVersions,
  curriculumModules,
  curriculumSessions,
  curriculumTopics,
  curriculumLearningOutcomes,
} from '../db/schema/curricula';
import {
  sessionContents,
  sessionContentVersions,
  theoryContentSections,
} from '../db/schema/session_contents';
import {
  sessionCompletions,
  participantNotes,
  participantNoteVersions,
} from '../db/schema/participant_notes';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { logger } from '../logger';
import {
  DEMO_PASSWORD,
  DEMO_IDS,
  demoInstitute,
  demoUsers,
  demoSubjects,
  demoEnrollments,
  demoCurriculum,
  demoCurriculumVersion,
  demoCurriculumModules,
  demoCurriculumSessions,
  demoCurriculumTopics,
  demoCurriculumLearningOutcomes,
  demoSessionContent,
  demoSessionContentVersion,
  demoTheoryContentSections,
  demoSessionCompletion,
  demoParticipantNote,
  demoParticipantNoteVersion,
} from './demo-data';

export const CACHE_FILE_PATH = path.resolve(process.cwd(), '.demo-seed-cache.json');

/**
 * Validates that demo seeding is authorized to execute.
 * Fails closed in production or if ENABLE_DEMO_SEED is not explicitly true.
 */
export function assertDemoSeedAllowed(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SECURITY VIOLATION: Seeding demo data is strictly prohibited in production environment.'
    );
  }
  if (process.env.ENABLE_DEMO_SEED !== 'true') {
    throw new Error(
      'DEMO SEED DISABLED: Set ENABLE_DEMO_SEED=true in environment to execute demo seeding.'
    );
  }
}

/**
 * Fast ping to check if PostgreSQL connection at DATABASE_URL is reachable.
 */
export async function isDatabaseReachable(timeoutSeconds = 2): Promise<boolean> {
  let testClient: ReturnType<typeof postgres> | null = null;
  try {
    const env = getServerEnv();
    testClient = postgres(env.DATABASE_URL, {
      max: 1,
      connect_timeout: timeoutSeconds,
      idle_timeout: 1,
    });
    await testClient`SELECT 1`;
    return true;
  } catch {
    return false;
  } finally {
    if (testClient) {
      try {
        await testClient.end({ timeout: 0.5 });
      } catch {
        // Ignore
      }
    }
  }
}

export interface SeedResult {
  success: boolean;
  instituteId: string;
  usersCreated: number;
  subjectsCreated: number;
  databaseSeeded: boolean;
  supabaseAuthSynced: boolean;
  cachedToDisk: boolean;
  message: string;
}

/**
 * Idempotently seeds demo entities into PostgreSQL and Supabase Auth.
 */
export async function seedDemoData(options?: {
  verbose?: boolean;
  syncSupabaseAuth?: boolean;
}): Promise<SeedResult> {
  assertDemoSeedAllowed();

  const verbose = options?.verbose ?? false;
  let databaseSeeded = false;
  let supabaseAuthSynced = false;

  const log = (msg: string) => {
    if (verbose) {
      console.log(`[SEED_DEMO] ${msg}`);
    }
  };

  log('Initiating demo seed sequence...');

  // 1. Check PostgreSQL Connectivity
  const dbReachable = await isDatabaseReachable(2);

  if (dbReachable) {
    log('PostgreSQL database is online. Seeding relational models via Drizzle ORM...');
    try {
      log('Seeding demo institute...');
      await db
        .insert(institutes)
        .values(demoInstitute)
        .onConflictDoUpdate({
          target: institutes.id,
          set: {
            name: demoInstitute.name,
            code: demoInstitute.code,
            domain: demoInstitute.domain,
            brandingConfig: demoInstitute.brandingConfig,
            updatedAt: new Date(),
          },
        });

      log('Seeding demo users...');
      for (const u of demoUsers) {
        await db
          .insert(users)
          .values(u)
          .onConflictDoUpdate({
            target: users.id,
            set: {
              email: u.email,
              firstName: u.firstName,
              lastName: u.lastName,
              role: u.role,
              metadata: u.metadata,
              isActive: u.isActive,
              updatedAt: new Date(),
            },
          });
      }

      log('Seeding demo subjects...');
      for (const s of demoSubjects) {
        await db
          .insert(subjects)
          .values(s)
          .onConflictDoUpdate({
            target: subjects.id,
            set: {
              name: s.name,
              code: s.code,
              status: s.status,
              theoryRequired: s.theoryRequired,
              practicalRequired: s.practicalRequired,
              theorySessionsCount: s.theorySessionsCount,
              theoryHoursPerSession: s.theoryHoursPerSession,
              practicalSessionsCount: s.practicalSessionsCount,
              practicalHoursPerSession: s.practicalHoursPerSession,
              practicalAssessmentType: s.practicalAssessmentType,
              programmingLanguage: s.programmingLanguage,
              technologyConfig: s.technologyConfig,
              updatedAt: new Date(),
            },
          });
      }

      log('Seeding enrollments...');
      for (const enr of demoEnrollments) {
        await db
          .insert(enrollments)
          .values(enr)
          .onConflictDoUpdate({
            target: enrollments.id,
            set: {
              status: enr.status,
            },
          });
      }

      log('Seeding curriculum & versions...');
      await db
        .insert(curricula)
        .values(demoCurriculum)
        .onConflictDoUpdate({
          target: curricula.id,
          set: {
            status: demoCurriculum.status,
            currentVersionId: demoCurriculum.currentVersionId,
            approvedVersionId: demoCurriculum.approvedVersionId,
            updatedAt: new Date(),
          },
        });

      await db
        .insert(curriculumVersions)
        .values(demoCurriculumVersion)
        .onConflictDoUpdate({
          target: curriculumVersions.id,
          set: {
            status: demoCurriculumVersion.status,
            title: demoCurriculumVersion.title,
            description: demoCurriculumVersion.description,
            totalSessions: demoCurriculumVersion.totalSessions,
            totalHours: demoCurriculumVersion.totalHours,
            isAuthoritative: demoCurriculumVersion.isAuthoritative,
            structureSnapshot: demoCurriculumVersion.structureSnapshot,
            updatedAt: new Date(),
          },
        });

      log('Seeding curriculum modules, sessions, topics, outcomes...');
      for (const m of demoCurriculumModules) {
        await db
          .insert(curriculumModules)
          .values(m)
          .onConflictDoUpdate({
            target: curriculumModules.id,
            set: {
              title: m.title,
              description: m.description,
              estimatedHours: m.estimatedHours,
              sequenceOrder: m.sequenceOrder,
            },
          });
      }

      for (const s of demoCurriculumSessions) {
        await db
          .insert(curriculumSessions)
          .values(s)
          .onConflictDoUpdate({
            target: curriculumSessions.id,
            set: {
              title: s.title,
              durationHours: s.durationHours,
              sequenceOrder: s.sequenceOrder,
              prerequisites: s.prerequisites,
              pedagogicalNotes: s.pedagogicalNotes,
              updatedAt: new Date(),
            },
          });
      }

      for (const t of demoCurriculumTopics) {
        await db
          .insert(curriculumTopics)
          .values(t)
          .onConflictDoUpdate({
            target: curriculumTopics.id,
            set: {
              title: t.title,
              description: t.description,
              subtopics: t.subtopics,
            },
          });
      }

      for (const lo of demoCurriculumLearningOutcomes) {
        await db
          .insert(curriculumLearningOutcomes)
          .values(lo)
          .onConflictDoNothing();
      }

      log('Seeding session content & theory sections...');
      await db
        .insert(sessionContents)
        .values(demoSessionContent)
        .onConflictDoUpdate({
          target: sessionContents.id,
          set: {
            status: demoSessionContent.status,
            currentVersionId: demoSessionContent.currentVersionId,
            finalizedVersionId: demoSessionContent.finalizedVersionId,
            isCompleted: demoSessionContent.isCompleted,
            completedAt: demoSessionContent.completedAt,
            completedBy: demoSessionContent.completedBy,
            updatedAt: new Date(),
          },
        });

      await db
        .insert(sessionContentVersions)
        .values(demoSessionContentVersion)
        .onConflictDoUpdate({
          target: sessionContentVersions.id,
          set: {
            status: demoSessionContentVersion.status,
            isAuthoritative: demoSessionContentVersion.isAuthoritative,
            totalPlannedMinutes: demoSessionContentVersion.totalPlannedMinutes,
            structureSnapshot: demoSessionContentVersion.structureSnapshot,
            updatedAt: new Date(),
          },
        });

      for (const sec of demoTheoryContentSections) {
        await db
          .insert(theoryContentSections)
          .values(sec)
          .onConflictDoUpdate({
            target: theoryContentSections.id,
            set: {
              title: sec.title,
              spokenScript: sec.spokenScript,
              instructorPrompts: sec.instructorPrompts,
              expectedResponses: sec.expectedResponses,
              misconceptions: sec.misconceptions,
              boardWork: sec.boardWork,
            },
          });
      }

      log('Seeding session completion milestone...');
      await db
        .insert(sessionCompletions)
        .values(demoSessionCompletion)
        .onConflictDoNothing();

      log('Seeding participant notes & packaged versions...');
      await db
        .insert(participantNotes)
        .values(demoParticipantNote)
        .onConflictDoUpdate({
          target: participantNotes.id,
          set: {
            status: demoParticipantNote.status,
            currentVersionId: demoParticipantNote.currentVersionId,
            finalizedVersionId: demoParticipantNote.finalizedVersionId,
            updatedAt: new Date(),
          },
        });

      await db
        .insert(participantNoteVersions)
        .values(demoParticipantNoteVersion)
        .onConflictDoUpdate({
          target: participantNoteVersions.id,
          set: {
            status: demoParticipantNoteVersion.status,
            isAuthoritative: demoParticipantNoteVersion.isAuthoritative,
            contentSnapshot: demoParticipantNoteVersion.contentSnapshot,
            markdownContent: demoParticipantNoteVersion.markdownContent,
            checksum: demoParticipantNoteVersion.checksum,
            updatedAt: new Date(),
          },
        });

      databaseSeeded = true;
      log('PostgreSQL database seeding completed successfully.');
    } catch (dbErr: unknown) {
      log(`Database seeding encountered error: ${dbErr instanceof Error ? dbErr.message : dbErr}`);
    }
  } else {
    log('Notice: PostgreSQL database at DATABASE_URL is not currently active.');
    log('Offline / standalone development mode active. Generating disk cache for local execution.');
  }

  // 2. Attempt Supabase Auth User Synchronization (if external Supabase configured)
  const clientEnv = getClientEnv();
  const isMockOrLocalSupabase =
    clientEnv.NEXT_PUBLIC_SUPABASE_URL.includes('mock-project.supabase.co') ||
    clientEnv.NEXT_PUBLIC_SUPABASE_URL.includes('localhost') ||
    clientEnv.NEXT_PUBLIC_SUPABASE_URL.includes('127.0.0.1');

  if (isMockOrLocalSupabase) {
    log('Using local Next.js development auth handler for session authentication (/auth/v1/token).');
    supabaseAuthSynced = true;
  } else if (options?.syncSupabaseAuth !== false) {
    try {
      const serverEnv = getServerEnv();
      const adminClient = createSupabaseClient(
        clientEnv.NEXT_PUBLIC_SUPABASE_URL,
        serverEnv.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { autoRefreshToken: false, persistSession: false } }
      );
      for (const u of demoUsers) {
        try {
          const { error: getErr, data: getUserData } =
            await adminClient.auth.admin.getUserById(u.id);

          if (!getErr && getUserData?.user) {
            await adminClient.auth.admin.updateUserById(u.id, {
              password: DEMO_PASSWORD,
              email: u.email,
              email_confirm: true,
              user_metadata: {
                first_name: u.firstName,
                last_name: u.lastName,
                role: u.role,
                institute_id: u.instituteId,
              },
              app_metadata: {
                role: u.role,
                institute_id: u.instituteId,
              },
            });
            log(`Updated existing Supabase Auth user: ${u.email}`);
          } else {
            await adminClient.auth.admin.createUser({
              id: u.id,
              email: u.email,
              password: DEMO_PASSWORD,
              email_confirm: true,
              user_metadata: {
                first_name: u.firstName,
                last_name: u.lastName,
                role: u.role,
                institute_id: u.instituteId,
              },
              app_metadata: {
                role: u.role,
                institute_id: u.instituteId,
              },
            });
            log(`Created Supabase Auth user: ${u.email}`);
          }
          supabaseAuthSynced = true;
        } catch (authErr: unknown) {
          log(`Notice: Supabase Auth sync for ${u.email} skipped: ${authErr instanceof Error ? authErr.message : authErr}`);
        }
      }
    } catch (clientErr: unknown) {
      log('Notice: Supabase Admin Client unavailable for remote auth sync.');
    }
  }

  // 3. Cache Seed Data to Disk for Offline Dev Mode
  let cachedToDisk = false;
  try {
    const cachePayload = {
      seededAt: new Date().toISOString(),
      institute: demoInstitute,
      users: demoUsers,
      subjects: demoSubjects,
      enrollments: demoEnrollments,
      curriculum: demoCurriculum,
      curriculumVersion: demoCurriculumVersion,
      curriculumModules: demoCurriculumModules,
      curriculumSessions: demoCurriculumSessions,
      curriculumTopics: demoCurriculumTopics,
      curriculumLearningOutcomes: demoCurriculumLearningOutcomes,
      sessionContent: demoSessionContent,
      sessionContentVersion: demoSessionContentVersion,
      theoryContentSections: demoTheoryContentSections,
      sessionCompletion: demoSessionCompletion,
      participantNote: demoParticipantNote,
      participantNoteVersion: demoParticipantNoteVersion,
    };
    fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(cachePayload, null, 2), 'utf8');
    cachedToDisk = true;
    log(`Persisted local demo seed cache to ${CACHE_FILE_PATH}`);
  } catch (fsErr) {
    logger.warn('Failed to write local demo seed cache', { error: fsErr });
  }

  return {
    success: true,
    instituteId: DEMO_IDS.INSTITUTE,
    usersCreated: demoUsers.length,
    subjectsCreated: demoSubjects.length,
    databaseSeeded,
    supabaseAuthSynced,
    cachedToDisk,
    message: 'Demo seed completed successfully.',
  };
}

/**
 * Resets / deletes all demo data for the demo institute.
 */
export async function resetDemoData(options?: { verbose?: boolean }): Promise<{ success: boolean; message: string }> {
  assertDemoSeedAllowed();

  const verbose = options?.verbose ?? false;
  const log = (msg: string) => {
    if (verbose) {
      console.log(`[RESET_DEMO] ${msg}`);
    }
  };

  log('Cleaning down demo data for institute: ' + DEMO_IDS.INSTITUTE);

  const dbReachable = await isDatabaseReachable(2);
  if (dbReachable) {
    try {
      // Delete in reverse dependency order
      await db
        .delete(participantNoteVersions)
        .where(eq(participantNoteVersions.curriculumVersionId, DEMO_IDS.CURRICULUM_VERSION_DBMS));
      await db
        .delete(participantNotes)
        .where(eq(participantNotes.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(sessionCompletions)
        .where(eq(sessionCompletions.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(theoryContentSections)
        .where(eq(theoryContentSections.sessionContentVersionId, DEMO_IDS.SESSION_CONTENT_VERSION_DBMS_1));
      await db
        .delete(sessionContentVersions)
        .where(eq(sessionContentVersions.curriculumVersionId, DEMO_IDS.CURRICULUM_VERSION_DBMS));
      await db
        .delete(sessionContents)
        .where(eq(sessionContents.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(curriculumLearningOutcomes)
        .where(eq(curriculumLearningOutcomes.curriculumVersionId, DEMO_IDS.CURRICULUM_VERSION_DBMS));
      await db
        .delete(curriculumTopics)
        .where(eq(curriculumTopics.sessionId, DEMO_IDS.SESSION_DBMS_1));
      await db
        .delete(curriculumSessions)
        .where(eq(curriculumSessions.curriculumVersionId, DEMO_IDS.CURRICULUM_VERSION_DBMS));
      await db
        .delete(curriculumModules)
        .where(eq(curriculumModules.curriculumVersionId, DEMO_IDS.CURRICULUM_VERSION_DBMS));
      await db
        .delete(curriculumVersions)
        .where(eq(curriculumVersions.curriculumId, DEMO_IDS.CURRICULUM_DBMS));
      await db
        .delete(curricula)
        .where(eq(curricula.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(enrollments)
        .where(inArray(enrollments.subjectId, [DEMO_IDS.SUBJECT_DBMS, DEMO_IDS.SUBJECT_PYTHON]));

      await db
        .delete(subjects)
        .where(eq(subjects.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(users)
        .where(eq(users.instituteId, DEMO_IDS.INSTITUTE));

      await db
        .delete(institutes)
        .where(eq(institutes.id, DEMO_IDS.INSTITUTE));

      log('Database cleanup completed.');
    } catch (err: unknown) {
      log(`Database reset skipped or had warning: ${err instanceof Error ? err.message : err}`);
    }
  }

  // Remove cache file
  try {
    if (fs.existsSync(CACHE_FILE_PATH)) {
      fs.unlinkSync(CACHE_FILE_PATH);
      log('Deleted .demo-seed-cache.json');
    }
  } catch {
    // Ignore cache deletion error
  }

  return {
    success: true,
    message: 'Demo data cleaned successfully.',
  };
}
