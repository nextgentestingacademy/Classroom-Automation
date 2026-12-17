#!/usr/bin/env tsx
import path from 'path';
import fs from 'fs';

// Automatically load .env.local if present
const envLocalPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envLocalPath)) {
  const envContent = fs.readFileSync(envLocalPath, 'utf8');
  envContent.split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const idx = trimmed.indexOf('=');
      const key = trimmed.slice(0, idx).trim();
      let val = trimmed.slice(idx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  });
}

// In local CLI script execution, default ENABLE_DEMO_SEED to true if not explicitly set
if (!process.env.ENABLE_DEMO_SEED && process.env.NODE_ENV !== 'production') {
  process.env.ENABLE_DEMO_SEED = 'true';
}

async function main() {
  const isReset = process.argv.includes('--reset') || process.argv.includes('-r');
  const { seedDemoData, resetDemoData } = await import('../src/lib/dev/seed-demo');
  const { DEMO_PASSWORD } = await import('../src/lib/dev/demo-data');

  console.log('================================================================');
  console.log('       NGTA CLASSROOM AUTOMATION — DEMO ENVIRONMENT SETUP       ');
  console.log('================================================================');

  if (isReset) {
    console.log('\n[!] Executing DEMO RESET...\n');
    const res = await resetDemoData({ verbose: true });
    console.log(`\n✓ ${res.message}\n`);
    process.exit(0);
  }

  console.log('\n[*] Executing DEMO SEED...\n');
  const result = await seedDemoData({ verbose: true });

  console.log('\n----------------------------------------------------------------');
  console.log('                     DEMO SEED COMPLETED                        ');
  console.log('----------------------------------------------------------------');
  console.log(`Institute ID      : ${result.instituteId}`);
  console.log(`Users Created     : ${result.usersCreated}`);
  console.log(`Subjects Created  : ${result.subjectsCreated}`);
  console.log(`PostgreSQL Seeded : ${result.databaseSeeded ? 'YES' : 'OFFLINE / CACHED'}`);
  console.log(`Disk Cache Ready  : ${result.cachedToDisk ? 'YES (.demo-seed-cache.json)' : 'NO'}`);
  console.log('----------------------------------------------------------------');
  console.log('\nAVAILABLE DEMO TEST ACCOUNTS:');
  console.log('================================================================');
  console.log(`Password for all demo accounts: ${DEMO_PASSWORD}\n`);
  console.log('1. INSTITUTE ADMINISTRATOR:');
  console.log('   Email     : admin@demo.local');
  console.log('   Role      : INSTITUTE_ADMIN');
  console.log('   Workflows : /admin, Institutional Settings, Audit Logs\n');
  console.log('2. FACULTY MEMBER:');
  console.log('   Email     : faculty@demo.local');
  console.log('   Role      : FACULTY');
  console.log('   Workflows : /faculty, Course Wizard, Approved Curriculum,');
  console.log('               Finalized Session Content, Presenter Mode,');
  console.log('               Session Completion & Participant Notes\n');
  console.log('3. PARTICIPANT / STUDENT:');
  console.log('   Email     : participant@demo.local');
  console.log('   Role      : PARTICIPANT');
  console.log('   Workflows : /participant, Enrolled Courses, Published Notes\n');
  console.log('================================================================');
  console.log('NEXT STEPS:');
  console.log('1. Run `npm run dev`');
  console.log('2. Open http://localhost:3000/login');
  console.log('3. Sign in with any of the accounts above');
  console.log('================================================================\n');

  process.exit(0);
}

main().catch((err) => {
  console.error('\n[ERROR] Demo seed failed:');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
