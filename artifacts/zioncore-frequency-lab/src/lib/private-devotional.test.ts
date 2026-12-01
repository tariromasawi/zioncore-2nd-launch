import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SACRED_MATRIX_REPETITION_TARGET,
  advanceSacredMatrixFlow,
  createDevotionalExport,
  createDevotionalRecord,
  createSacredMatrixFlow,
  restartSacredMatrixFlow,
  setSacredMatrixRepetitionCount,
  startSacredMatrixFlow,
} from '@/lib/private-devotional';

const validDraft = {
  title: 'A family blessing',
  recordType: 'family-blessing' as const,
  intention: 'unity' as const,
  personOrFamilyLabel: 'Family',
  content: 'A private, user-authored blessing.',
};

test('devotional entries are validated, user-authored, and have no account or sharing metadata', () => {
  const record = createDevotionalRecord(
    { ...validDraft, title: '  A private title  ', content: '  Personal words.  ' },
    { id: 'ba40e443-39c5-4d39-b0ce-f61c02a63cde', now: new Date('2026-11-12T12:00:00.000Z') },
  );
  assert.equal(record.title, 'A private title');
  assert.equal(record.content, 'Personal words.');
  assert.equal(record.createdAt, '2026-11-12T12:00:00.000Z');
  assert.equal('uid' in record, false);
  assert.equal('shared' in record, false);
});

test('devotional entries reject empty or overlong private text', () => {
  assert.throws(() => createDevotionalRecord({ ...validDraft, content: '  ' }), /Write a prayer/);
  assert.throws(() => createDevotionalRecord({ ...validDraft, title: 'x'.repeat(121) }));
  assert.throws(() => createDevotionalRecord({ ...validDraft, personOrFamilyLabel: 'x'.repeat(121) }));
});

test('user-initiated export includes only supplied records and excludes shared collections', () => {
  const record = createDevotionalRecord(validDraft, {
    id: 'ba40e443-39c5-4d39-b0ce-f61c02a63cde',
    now: new Date('2026-11-12T12:00:00.000Z'),
  });
  const exported = createDevotionalExport([record], new Date('2026-11-12T12:10:00.000Z'));
  assert.equal(exported.userInitiated, true);
  assert.equal(exported.sharedCollectionIncluded, false);
  assert.equal(exported.storage, 'temporary-in-memory-session');
  assert.equal(exported.records.length, 1);
  assert.equal('ownerUid' in exported, false);
});

test('symbolic matrix flow is finite, user-initiated, and never touches auth or saved entries', () => {
  const notStarted = createSacredMatrixFlow();
  assert.throws(() => advanceSacredMatrixFlow(notStarted), /Begin the symbolic session first/);
  assert.throws(() => setSacredMatrixRepetitionCount(notStarted, 1), /Start an active symbolic session/);

  let flow = startSacredMatrixFlow(notStarted);
  assert.equal(flow.stageId, 'intention');
  flow = setSacredMatrixRepetitionCount(flow, SACRED_MATRIX_REPETITION_TARGET);
  assert.equal(flow.completedRepetitions, 1200);

  const stages = [flow.stageId];
  while (flow.stageId !== 'complete') {
    flow = advanceSacredMatrixFlow(flow);
    stages.push(flow.stageId);
  }
  assert.deepEqual(stages, ['intention', 'opening', 'expansion', 'culmination', 'closing', 'complete']);
  assert.throws(() => advanceSacredMatrixFlow(flow), /Restart the symbolic session/);
  assert.throws(
    () => setSacredMatrixRepetitionCount(flow, 0),
    /Start an active symbolic session/,
  );
  assert.deepEqual(restartSacredMatrixFlow(), {
    stageId: 'not-started',
    completedRepetitions: 0,
  });
});

test('symbolic prayer count rejects fractions, negative values, and values above the target', () => {
  const active = startSacredMatrixFlow(createSacredMatrixFlow());
  for (const invalidCount of [-1, 1.5, SACRED_MATRIX_REPETITION_TARGET + 1]) {
    assert.throws(() => setSacredMatrixRepetitionCount(active, invalidCount), /whole number/);
  }
});
