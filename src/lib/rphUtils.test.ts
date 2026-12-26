import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateDurationBetweenTimes,
  calculateTotalDuration,
  createSampleRph,
  deriveDayFromDate,
  generatePbdReflection,
  sanitizeEmailHeader,
  sanitizeGoogleId,
  scoreLocalSearch,
} from './rphUtils.ts';
import { buildTrackerCsv, buildWordDocHtml } from './exportUtils.ts';
import { DEFAULT_PROFILE } from '../../server/localStore.ts';

test('deriveDayFromDate returns accurate EN and BM weekday names', () => {
  assert.equal(deriveDayFromDate('2026-04-13', 'EN'), 'Monday');
  assert.equal(deriveDayFromDate('2026-04-13', 'BM'), 'Isnin');
  assert.equal(deriveDayFromDate('2026-04-17', 'BM'), 'Jumaat');
  assert.equal(deriveDayFromDate('invalid', 'EN'), '');
});

test('duration helpers compute stage and time-range totals', () => {
  assert.equal(calculateDurationBetweenTimes('08:00', '09:30'), 90);
  assert.equal(calculateDurationBetweenTimes('10:00', '09:00'), 60);
  const sample = createSampleRph();
  assert.equal(calculateTotalDuration(sample.activities), 60);
});

test('generatePbdReflection formats EN and BM reflections with mastery percentage', () => {
  const pbd = {
    totalStudents: 30,
    presentStudents: 25,
    achievedCount: 20,
    remedialCount: 5,
    tp1: 0,
    tp2: 2,
    tp3: 3,
    tp4: 10,
    tp5: 8,
    tp6: 2,
    notes: 'Good teamwork',
  };
  const en = generatePbdReflection(pbd, 'EN');
  assert.match(en, /25\/30/);
  assert.match(en, /80%/);
  assert.match(en, /TP4: 10/);
  assert.match(en, /Good teamwork/);

  const bm = generatePbdReflection(pbd, 'BM');
  assert.match(bm, /Kehadiran: 25\/30/);
  assert.match(bm, /80%/);
  assert.match(bm, /pemulihan/);
});

test('sanitizers block invalid Google IDs and email header injection', () => {
  assert.equal(sanitizeGoogleId('1AbCdEfGhIjKlMnOpQr_123'), '1AbCdEfGhIjKlMnOpQr_123');
  assert.throws(() => sanitizeGoogleId('../etc/passwd'));
  assert.throws(() => sanitizeGoogleId('short'));

  assert.equal(sanitizeEmailHeader('user@example.com\r\nBcc: evil@test.com'), 'user@example.com Bcc: evil@test.com');
  assert.equal(sanitizeEmailHeader('Subject line\nInjected').includes('\n'), false);
});

test('buildTrackerCsv escapes commas, quotes, and includes UTF-8 BOM', () => {
  const sample = createSampleRph();
  sample.topic = 'Digital, "Smart" Wellbeing';
  const csv = buildTrackerCsv([sample]);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.match(csv, /"Digital, ""Smart"" Wellbeing"/);
});

test('buildWordDocHtml includes school header, standards, and signature block', () => {
  const sample = createSampleRph();
  const html = buildWordDocHtml([sample], {
    ...DEFAULT_PROFILE,
    schoolName: 'SMK Test Jaya',
    teacherName: 'Cikgu Amin',
  });
  assert.match(html, /SMK Test Jaya/);
  assert.match(html, /Cikgu Amin/);
  assert.match(html, /Content Standards/);
  assert.match(html, /Prepared by/);
});

test('scoreLocalSearch ranks saved RPHs and built-in KPM corpus', () => {
  const sample = createSampleRph();
  const results = scoreLocalSearch('argumentative', [sample], [], 'all');
  assert.ok(results.length >= 1);
  assert.equal(results[0].source, 'rph');

  const corpusOnly = scoreLocalSearch('garis lurus', [sample], [], 'corpus');
  assert.ok(corpusOnly.length >= 1);
  assert.equal(corpusOnly[0].source, 'corpus');
});
