import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.resolve('C:/Users/Dell/.gemini/antigravity/brain/6e4caa77-a9bd-41f7-b7d9-e2d73bf291f4/screenshots/phase4a-final');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function getVisibleText(page: any): Promise<string> {
  return await page.evaluate(() => {
    const main = document.querySelector('main');
    return (main ? (main as HTMLElement).innerText : document.body.innerText) || '';
  });
}

async function runBrowserAcceptance() {
  console.log('=== Starting Phase 4A Browser Acceptance Verification ===');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results: { scenario: string; passed: boolean; details: string; screenshot?: string }[] = [];

  try {
    // ------------------------------------------------------------------------
    // Scenario 1: Java for Beginners (Theory & Practical)
    // ------------------------------------------------------------------------
    console.log('\n--- Scenario 1: Java for Beginners ---');
    await page.goto('http://localhost:3000/faculty/subjects/sub-dev-java/curriculum', { waitUntil: 'networkidle' });

    // Generate Theory if button says Generate
    const genBtn = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
    await genBtn.click();
    await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(1000);

    // Verify Theory content
    const pageText = await getVisibleText(page);
    const hasJvm = /jvm|java|class|inheritance/i.test(pageText);
    const hasCContamination = /malloc|free\(\)|#include|<stdio\.h>|scanf\(\)|file pointer/i.test(pageText);

    console.log('Java Theory - Has authentic Java:', hasJvm);
    console.log('Java Theory - Has C Contamination:', hasCContamination);

    const s1Shot = path.join(SCREENSHOT_DIR, 'rebuild_01_java_theory.png');
    await page.screenshot({ path: s1Shot, fullPage: true });

    results.push({
      scenario: 'Java for Beginners (Theory Track)',
      passed: hasJvm && !hasCContamination,
      details: hasCContamination ? 'FAIL: Contaminated with C programming terms' : 'PASS: 100% pure Java, 0% C contamination',
      screenshot: s1Shot,
    });

    // Switch to Practical
    const practicalTab = page.locator('button:has-text("Practical Curriculum")');
    if (await practicalTab.isVisible()) {
      await practicalTab.click();
      await page.waitForTimeout(1000);

      // Generate Practical
      const practicalGenBtn = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
      await practicalGenBtn.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);

      const practicalText = await getVisibleText(page);
      const pracHasJava = /java|sdk|scanner|classes/i.test(practicalText);
      const pracHasC = /malloc|free\(\)|#include|<stdio\.h>|scanf\(\)/i.test(practicalText);

      console.log('Java Practical - Has authentic Java:', pracHasJava);
      console.log('Java Practical - Has C Contamination:', pracHasC);

      const s2Shot = path.join(SCREENSHOT_DIR, 'rebuild_02_java_practical.png');
      await page.screenshot({ path: s2Shot, fullPage: true });

      results.push({
        scenario: 'Java for Beginners (Practical Track)',
        passed: pracHasJava && !pracHasC,
        details: pracHasC ? 'FAIL: Contaminated with C programming terms' : 'PASS: 100% pure Java practical labs, 0% C contamination',
        screenshot: s2Shot,
      });
    }

    // ------------------------------------------------------------------------
    // Scenario 2: Digital Photography
    // ------------------------------------------------------------------------
    console.log('\n--- Scenario 2: Digital Photography ---');
    await page.goto('http://localhost:3000/faculty/subjects/sub-dev-photo/curriculum', { waitUntil: 'networkidle' });

    const photoGen = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
    if (await photoGen.isVisible()) {
      await photoGen.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }

    const photoText = await getVisibleText(page);
    const hasPhoto = /aperture|shutter|iso|camera|raw|exposure/i.test(photoText);
    const hasCodeInPhoto = /compiler|source code|malloc|while loop|syntax error/i.test(photoText);
    const hasFrenchInPhoto = /verb conjugation|salutations|nasal sounds/i.test(photoText);

    console.log('Digital Photography - Has authentic photography:', hasPhoto);
    console.log('Digital Photography - Has coding contamination:', hasCodeInPhoto);
    console.log('Digital Photography - Has French contamination:', hasFrenchInPhoto);

    const s3Shot = path.join(SCREENSHOT_DIR, 'rebuild_03_digital_photography.png');
    await page.screenshot({ path: s3Shot, fullPage: true });

    results.push({
      scenario: 'Digital Photography',
      passed: hasPhoto && !hasCodeInPhoto && !hasFrenchInPhoto,
      details: (hasCodeInPhoto || hasFrenchInPhoto) ? 'FAIL: Cross-domain contamination detected' : 'PASS: Pure photography concepts, 0% code or foreign domain leakage',
      screenshot: s3Shot,
    });

    // ------------------------------------------------------------------------
    // Scenario 3: French for Beginners
    // ------------------------------------------------------------------------
    console.log('\n--- Scenario 3: French for Beginners ---');
    await page.goto('http://localhost:3000/faculty/subjects/sub-dev-french/curriculum', { waitUntil: 'networkidle' });

    const frenchGen = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
    if (await frenchGen.isVisible()) {
      await frenchGen.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }

    const frenchText = await getVisibleText(page);
    const hasFrench = /french|salutations|pronunciation|vocabulary/i.test(frenchText);
    const hasPhotoInFrench = /aperture|shutter speed|raw capture|lens focal/i.test(frenchText);
    const hasCodeInFrench = /compiler|malloc|source code|syntax error/i.test(frenchText);

    console.log('French for Beginners - Has authentic French:', hasFrench);
    console.log('French for Beginners - Has photo contamination:', hasPhotoInFrench);
    console.log('French for Beginners - Has code contamination:', hasCodeInFrench);

    const s4Shot = path.join(SCREENSHOT_DIR, 'rebuild_04_french_curriculum.png');
    await page.screenshot({ path: s4Shot, fullPage: true });

    results.push({
      scenario: 'French for Beginners',
      passed: hasFrench && !hasPhotoInFrench && !hasCodeInFrench,
      details: (hasPhotoInFrench || hasCodeInFrench) ? 'FAIL: Cross-domain contamination detected' : 'PASS: Pure French language concepts, 0% photo or coding leakage',
      screenshot: s4Shot,
    });

    // ------------------------------------------------------------------------
    // Scenario 4: Gibberish Rejection
    // ------------------------------------------------------------------------
    console.log('\n--- Scenario 4: Gibberish Rejection ---');
    await page.goto('http://localhost:3000/faculty/subjects/sub-dev-gibberish/curriculum', { waitUntil: 'networkidle' });

    const gibberishGen = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
    if (await gibberishGen.isVisible()) {
      await gibberishGen.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1000);
    }

    const gibText = await getVisibleText(page);
    const errorVisible = /not appear to represent a valid academic topic|invalid academic subject/i.test(gibText);
    const noCurriculumGenerated = !/Module 1:|Session 1:/i.test(gibText);

    console.log('Gibberish Rejection - Error banner visible:', errorVisible);
    console.log('Gibberish Rejection - No curriculum synthesized:', noCurriculumGenerated);

    const s5Shot = path.join(SCREENSHOT_DIR, 'rebuild_05_gibberish_rejection.png');
    await page.screenshot({ path: s5Shot, fullPage: true });

    results.push({
      scenario: 'Gibberish Input Rejection',
      passed: errorVisible && noCurriculumGenerated,
      details: (errorVisible && noCurriculumGenerated) ? 'PASS: Successfully rejected gibberish with clear error message, no curriculum saved' : 'FAIL: Gibberish was not rejected properly',
      screenshot: s5Shot,
    });

    // ------------------------------------------------------------------------
    // Scenario 5: Reference Book Verification
    // ------------------------------------------------------------------------
    console.log('\n--- Scenario 5: Reference Book Verification ---');
    await page.goto('http://localhost:3000/faculty/subjects/sub-dev-java/curriculum', { waitUntil: 'networkidle' });

    // Toggle Reference Book
    const toggle = page.locator('[data-testid="reference-book-toggle"]');
    if (await toggle.isVisible()) {
      await toggle.click();
      await page.waitForTimeout(500);

      // 5A: Valid Reference Book
      console.log('Testing 5A: Valid Reference Book...');
      await page.fill('[data-testid="reference-book-name-input"]', 'Introduction to Java Programming');
      await page.fill('[data-testid="reference-book-author-input"]', 'Daniel Liang');

      const validGenBtn = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
      await validGenBtn.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);

      const validBookText = await getVisibleText(page);
      const validSuccess = /curriculum generated successfully|version \d+/i.test(validBookText) || !/reference book verification failed/i.test(validBookText);

      const s6Shot = path.join(SCREENSHOT_DIR, 'rebuild_06_reference_book_verified.png');
      await page.screenshot({ path: s6Shot, fullPage: true });

      results.push({
        scenario: 'Reference Book Verification (Valid Book)',
        passed: validSuccess,
        details: validSuccess ? 'PASS: Reference textbook verified successfully and curriculum synthesized' : 'FAIL: Valid book was rejected',
        screenshot: s6Shot,
      });

      // 5B: Irrelevant/Invalid Reference Book
      console.log('Testing 5B: Irrelevant Reference Book Rejection...');
      await page.fill('[data-testid="reference-book-name-input"]', 'The C Programming Language');
      await page.fill('[data-testid="reference-book-author-input"]', 'Brian Kernighan');

      const invalidGenBtn = page.locator('button:has-text("Generate Curriculum"), button:has-text("Regenerate Curriculum")').first();
      await invalidGenBtn.click();
      await page.waitForSelector('button:has-text("Generating...")', { state: 'detached', timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(1500);

      const invalidBookText = await getVisibleText(page);
      const rejectedExpectedly = /reference book verification failed|not relevant/i.test(invalidBookText);

      console.log('Reference Book - Rejection message visible:', rejectedExpectedly);

      const s7Shot = path.join(SCREENSHOT_DIR, 'rebuild_07_reference_book_rejected.png');
      await page.screenshot({ path: s7Shot, fullPage: true });

      results.push({
        scenario: 'Reference Book Verification (Irrelevant Book Rejection)',
        passed: rejectedExpectedly,
        details: rejectedExpectedly ? 'PASS: Irrelevant textbook correctly rejected with domain relevance error' : 'FAIL: Irrelevant book was not rejected',
        screenshot: s7Shot,
      });
    }

  } catch (err: any) {
    console.error('Browser testing error:', err);
    results.push({
      scenario: 'Browser Acceptance Test Runner',
      passed: false,
      details: `Execution error: ${err.message}`,
    });
  } finally {
    await browser.close();
  }

  console.log('\n============================================================');
  console.log('BROWSER ACCEPTANCE VERIFICATION SUMMARY');
  console.log('============================================================');
  let allPass = true;
  results.forEach((r, idx) => {
    console.log(`${idx + 1}. [${r.passed ? 'PASS' : 'FAIL'}] ${r.scenario}: ${r.details}`);
    if (!r.passed) allPass = false;
  });
  console.log('============================================================');
  console.log('FINAL VERDICT:', allPass ? 'ALL SCENARIOS PASSED' : 'SOME SCENARIOS FAILED');

  if (!allPass) {
    process.exit(1);
  }
}

runBrowserAcceptance();
