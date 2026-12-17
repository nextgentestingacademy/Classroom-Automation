import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const DIRS = [
  path.resolve('docs/screenshots/phase4a-final'),
  path.resolve('docs/screenshots/phase4a-remediation-6'),
];

for (const d of DIRS) {
  if (!fs.existsSync(d)) {
    fs.mkdirSync(d, { recursive: true });
  }
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const networkErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('requestfailed', (req) => {
    if (!req.url().includes('favicon.ico')) {
      networkErrors.push(`${req.method()} ${req.url()} - ${req.failure()?.errorText}`);
    }
  });

  async function capture(filename) {
    for (const d of DIRS) {
      await page.screenshot({ path: path.join(d, filename) });
    }
    console.log(`[SCREENSHOT] ${filename}`);
  }

  // 1. Login
  console.log('--- 1. Login ---');
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'faculty@demo.local');
  await page.fill('input[type="password"]', 'DemoPassword123!');
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 30000 });
  await sleep(1000);

  // 01 Navigation Overview
  console.log('--- 01 Navigation Overview ---');
  await page.goto(`${BASE_URL}/faculty`, { waitUntil: 'networkidle' });
  await sleep(1000);
  await capture('01_navigation_overview.png');

  // 02 Subject Manager
  console.log('--- 02 Subject Manager ---');
  await page.goto(`${BASE_URL}/faculty/subjects`, { waitUntil: 'networkidle' });
  await sleep(1000);
  await capture('02_subject_manager.png');

  // 03 Curriculum Hub
  console.log('--- 03 Curriculum Hub ---');
  await page.goto(`${BASE_URL}/faculty/curriculum`, { waitUntil: 'networkidle' });
  await sleep(1000);
  await capture('03_curriculum_hub.png');

  // 04 C Programming Curriculum
  console.log('--- SCENARIO 1: Art of Programming using C ---');
  await page.goto(`${BASE_URL}/faculty/subjects`, { waitUntil: 'networkidle' });
  await sleep(1000);

  const cRow = page.locator('tr:has-text("Art of Programming using C")').first();
  await cRow.waitFor({ state: 'visible', timeout: 15000 });
  const currLink = cRow.locator('a:has-text("Curriculum")').first();
  await currLink.click();
  await page.waitForURL((url) => url.pathname.includes('/curriculum'), { timeout: 30000 });
  await sleep(1000);

  // Check if needs generation
  const genBtn = page.locator('button:has-text("Generate curriculum"), button:has-text("Generate")').first();
  if ((await genBtn.count()) > 0 && (await genBtn.isVisible())) {
    console.log('Generating C Programming curriculum...');
    await genBtn.click();
    await page.waitForSelector('button:has-text("Approve Curriculum"), button:has-text("Approve Version")', { timeout: 30000 });
    await sleep(1000);
  }
  await capture('04_art_of_programming_curriculum.png');

  // SCENARIO 2: Edit Session High Contrast & Cancel State Integrity
  console.log('--- SCENARIO 2: Edit Session High Contrast & Cancel ---');
  const editBtn = page.locator('button:has-text("Edit")').first();
  await editBtn.scrollIntoViewIfNeeded();
  await editBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(800);
  await capture('05_edit_session_high_contrast.png');

  // Get initial title and mutate
  const titleInput = page.locator('input#session-title-input');
  const originalTitle = await titleInput.inputValue();
  console.log('Original Session 1 Title:', originalTitle);
  await titleInput.fill('MUTATED TITLE FOR CANCEL TEST');
  await sleep(300);

  // Cancel edit
  const cancelBtn = page.locator('div[role="dialog"] button:has-text("Cancel")').first();
  await cancelBtn.click();
  await sleep(800);

  // Verify tree viewer still shows original title
  const treeSessionTitle = await page.locator('.p-4.space-y-4 h4').first().innerText();
  console.log('Tree Session 1 Title after Cancel:', treeSessionTitle);
  if (treeSessionTitle.includes('MUTATED TITLE')) {
    throw new Error('Cancel failed: unapplied edit leaked to tree viewer!');
  }
  await capture('08_cancel_state_integrity.png');

  // SCENARIO 5: Gibberish Regeneration Rejection
  console.log('--- SCENARIO 5: Gibberish Regeneration Rejection ---');
  await editBtn.scrollIntoViewIfNeeded();
  await editBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(500);

  const regenInput = page.locator('input#session-regen-input');
  await regenInput.fill('Trtfdsdf');
  await sleep(200);

  const triggerRegenBtn = page.locator('div[role="dialog"] button:has-text("Regenerate")').first();
  await triggerRegenBtn.click();
  await sleep(1500);
  await capture('06_gibberish_regeneration_rejection.png');

  // Verify error banner is visible
  const regenErrorBanner = page.locator('div:has-text("Unable to regenerate this session from the supplied instruction")');
  const isErrVisible = await regenErrorBanner.first().isVisible();
  console.log('Gibberish authoritative error visible:', isErrVisible);

  // SCENARIO 6: Valid Selective Regeneration in C
  console.log('--- SCENARIO 6: Valid Selective Regeneration ---');
  await regenInput.fill('Focus specifically on variables, constants, fundamental data types, and arithmetic operators with beginner exercises');
  await sleep(200);
  await triggerRegenBtn.click();
  await sleep(3000);
  await capture('07_valid_regeneration.png');

  // Apply Changes to persist
  const applyBtn = page.locator('button:has-text("Apply Changes")');
  await applyBtn.click();
  await sleep(1000);

  // SCENARIO 7: Blank Session Validation
  console.log('--- SCENARIO 7: Blank Session Validation ---');
  await editBtn.scrollIntoViewIfNeeded();
  await editBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(500);

  await page.fill('input#session-title-input', '');
  await sleep(200);
  await page.locator('button:has-text("Apply Changes")').click();
  await sleep(500);
  await capture('09_blank_session_validation.png');

  // Cancel blank modal
  await page.locator('div[role="dialog"] button:has-text("Cancel")').first().click();
  await sleep(800);

  // SCENARIO 8: Digital Photography Practical Track & Selective Regeneration
  console.log('--- SCENARIO 8: Digital Photography Practical Track ---');
  await page.goto(`${BASE_URL}/faculty/subjects`, { waitUntil: 'networkidle' });
  await sleep(1000);

  const photoRow = page.locator('tr:has-text("Digital Photography")').first();
  await photoRow.waitFor({ state: 'visible', timeout: 15000 });
  const photoCurrLink = photoRow.locator('a:has-text("Curriculum")').first();
  await photoCurrLink.click();
  await page.waitForURL((url) => url.pathname.includes('/curriculum'), { timeout: 30000 });
  await sleep(800);

  const genPracBtn = page.locator('button:has-text("Generate practical curriculum"), button:has-text("Generate")').first();
  if ((await genPracBtn.count()) > 0 && (await genPracBtn.isVisible())) {
    await genPracBtn.click();
    await page.waitForSelector('button:has-text("Approve Curriculum"), button:has-text("Approve Version")', { timeout: 30000 });
    await sleep(1000);
  }
  await capture('10_digital_photography_practical_curriculum.png');

  // Regenerate session in Photography with panoramic instruction
  const photoEditBtn = page.locator('button:has-text("Edit")').first();
  await photoEditBtn.scrollIntoViewIfNeeded();
  await photoEditBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(500);

  const photoRegenInput = page.locator('input#session-regen-input');
  await photoRegenInput.fill('Focus specifically on panoramic capture, camera movement, frame overlap, and image stitching');
  await sleep(200);
  await page.locator('div[role="dialog"] button:has-text("Regenerate")').first().click();
  await sleep(3000);
  await capture('11_photo_panoramic_selective_regeneration.png');
  await page.locator('button:has-text("Apply Changes")').click();
  await sleep(1000);

  // SCENARIO 9: French for Beginners
  console.log('--- SCENARIO 9: French for Beginners ---');
  await page.goto(`${BASE_URL}/faculty/subjects`, { waitUntil: 'networkidle' });
  await sleep(1000);

  const frenchRow = page.locator('tr:has-text("French for Beginners")').first();
  await frenchRow.waitFor({ state: 'visible', timeout: 15000 });
  const frenchCurrLink = frenchRow.locator('a:has-text("Curriculum")').first();
  await frenchCurrLink.click();
  await page.waitForURL((url) => url.pathname.includes('/curriculum'), { timeout: 30000 });
  await sleep(1000);

  const genFrenchBtn = page.locator('button:has-text("Generate curriculum"), button:has-text("Generate")').first();
  if ((await genFrenchBtn.count()) > 0 && (await genFrenchBtn.isVisible())) {
    await genFrenchBtn.click();
    await page.waitForSelector('button:has-text("Approve Curriculum"), button:has-text("Approve Version")', { timeout: 30000 });
    await sleep(1000);
  }
  await capture('12_french_curriculum.png');

  // Regenerate session in French with greetings and vous/tu
  const frenchEditBtn = page.locator('button:has-text("Edit")').first();
  await frenchEditBtn.scrollIntoViewIfNeeded();
  await frenchEditBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(500);

  const frenchRegenInput = page.locator('input#session-regen-input');
  await frenchRegenInput.fill('Focus specifically on French greetings, polite inquiries, phonetics, and the difference between formal vous and informal tu');
  await sleep(200);
  await page.locator('div[role="dialog"] button:has-text("Regenerate")').first().click();
  await sleep(3000);
  await capture('13_french_salutations_regeneration.png');
  await page.locator('button:has-text("Apply Changes")').click();
  await sleep(1000);

  // SCENARIO 10: Curriculum Approval Dialog
  console.log('--- SCENARIO 10: Curriculum Approval Dialog ---');
  const approveBtn = page.locator('button:has-text("Approve Curriculum"), button:has-text("Approve Version")').first();
  await approveBtn.click();
  await page.waitForSelector('div[role="dialog"]', { timeout: 10000 });
  await sleep(800);
  await capture('14_approval_dialog.png');

  // Cancel approval
  await page.locator('div[role="dialog"] button:has-text("Cancel")').first().click();
  await sleep(800);

  // SCENARIO 11: Materials Gate Before Approval
  console.log('--- SCENARIO 11: Materials Gate Before Approval ---');
  const materialsLink = page.locator('a:has-text("Materials")').first();
  await materialsLink.scrollIntoViewIfNeeded();
  await materialsLink.click();
  await page.waitForURL((url) => url.pathname.includes('/sessions/'), { timeout: 30000 });
  await sleep(1000);
  await capture('15_materials_approval_gate.png');

  // SCENARIO 12: Presenter Phase 4B Release Gate
  console.log('--- SCENARIO 12: Presenter Phase 4B Release Gate ---');
  const currentSessionUrl = page.url();
  await page.goto(`${currentSessionUrl}/presenter`, { waitUntil: 'networkidle' });
  await sleep(1000);

  const phaseGateNotice = page.locator('text=Presenter Script generation is available after the Phase 4B session-content engine is enabled');
  const isGateVisible = await phaseGateNotice.first().isVisible();
  console.log('Phase 4B Release Gate notice visible:', isGateVisible);
  await capture('16_presenter_phase4b_gate.png');

  await browser.close();

  console.log('==============================================');
  console.log('PLAYWRIGHT TEST EXECUTION COMPLETED');
  console.log('Console Errors Count:', consoleErrors.length);
  if (consoleErrors.length > 0) console.log('Console Errors:', consoleErrors);
  console.log('Network Errors Count:', networkErrors.length);
  if (networkErrors.length > 0) console.log('Network Errors:', networkErrors);
  console.log('Page Errors Count:', pageErrors.length);
  if (pageErrors.length > 0) console.log('Page Errors:', pageErrors);
  console.log('==============================================');
}

main().catch((err) => {
  console.error('Playwright execution error:', err);
  process.exit(1);
});
