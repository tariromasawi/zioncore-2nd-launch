import { z } from 'zod';

export const DEVOTIONAL_INTENTIONS = [
  'wellbeing',
  'wisdom',
  'protection',
  'prosperity',
  'unity',
  'compassion',
  'successful-endeavours',
  'spiritual-growth',
  'remembrance',
  'gratitude',
  'other',
] as const;

export const DEVOTIONAL_RECORD_TYPES = [
  'prayer-intention',
  'private-journal',
  'family-blessing',
] as const;

export const SACRED_MATRIX_REPETITION_TARGET = 1_200;

export const SACRED_MATRIX_STAGES = [
  { id: 'intention', label: 'Set an intention', sequence: '' },
  { id: 'opening', label: 'Opening pattern', sequence: '7 · 9 · 3' },
  { id: 'expansion', label: 'Expanded pattern', sequence: '77 · 99 · 33' },
  { id: 'culmination', label: 'Culminating pattern', sequence: '777 · 999 · 333' },
  { id: 'closing', label: 'Close with reflection', sequence: '∞' },
] as const;

export type SacredMatrixStageId = (typeof SACRED_MATRIX_STAGES)[number]['id'];
export type SacredMatrixFlow = {
  stageId: SacredMatrixStageId | 'not-started' | 'complete';
  completedRepetitions: number;
};

const sacredMatrixStageIds = SACRED_MATRIX_STAGES.map(stage => stage.id);

export function createSacredMatrixFlow(): SacredMatrixFlow {
  return { stageId: 'not-started', completedRepetitions: 0 };
}

export function startSacredMatrixFlow(flow: SacredMatrixFlow): SacredMatrixFlow {
  if (flow.stageId !== 'not-started') {
    throw new Error('Restart the current symbolic session before starting again.');
  }
  return { ...flow, stageId: 'intention' };
}

export function advanceSacredMatrixFlow(flow: SacredMatrixFlow): SacredMatrixFlow {
  if (flow.stageId === 'not-started') {
    throw new Error('Begin the symbolic session first.');
  }
  if (flow.stageId === 'complete') {
    throw new Error('Restart the symbolic session before continuing.');
  }

  const currentIndex = sacredMatrixStageIds.indexOf(flow.stageId);
  const nextStage = sacredMatrixStageIds[currentIndex + 1];
  return {
    ...flow,
    stageId: nextStage ?? 'complete',
  };
}

export function setSacredMatrixRepetitionCount(
  flow: SacredMatrixFlow,
  count: number,
): SacredMatrixFlow {
  if (flow.stageId === 'not-started' || flow.stageId === 'complete') {
    throw new Error('Start an active symbolic session before updating its optional count.');
  }
  if (!Number.isSafeInteger(count) || count < 0 || count > SACRED_MATRIX_REPETITION_TARGET) {
    throw new Error(`Enter a whole number from 0 to ${SACRED_MATRIX_REPETITION_TARGET}.`);
  }
  return { ...flow, completedRepetitions: count };
}

export function restartSacredMatrixFlow(): SacredMatrixFlow {
  return createSacredMatrixFlow();
}

export const devotionalDraftSchema = z.object({
  title: z.string().trim().min(1, 'Add a short title.').max(120),
  recordType: z.enum(DEVOTIONAL_RECORD_TYPES),
  intention: z.enum(DEVOTIONAL_INTENTIONS),
  personOrFamilyLabel: z.string().trim().max(120),
  content: z.string().trim().min(1, 'Write a prayer, reflection, or blessing.').max(4_000),
}).strict();

const devotionalRecordSchema = devotionalDraftSchema.extend({
  id: z.string().uuid(),
  createdAt: z.string().datetime(),
}).strict();

const devotionalExportSchema = z.object({
  schema: z.literal('zioncore.private-devotional-export/v1'),
  exportedAt: z.string().datetime(),
  storage: z.literal('temporary-in-memory-session'),
  userInitiated: z.literal(true),
  sharedCollectionIncluded: z.literal(false),
  records: z.array(devotionalRecordSchema).max(200),
}).strict();

export type DevotionalDraft = z.infer<typeof devotionalDraftSchema>;
export type DevotionalRecord = z.infer<typeof devotionalRecordSchema>;
export type DevotionalExport = z.infer<typeof devotionalExportSchema>;

export function createDevotionalRecord(
  input: unknown,
  options: { id?: string; now?: Date } = {},
): DevotionalRecord {
  const draft = devotionalDraftSchema.parse(input);
  return devotionalRecordSchema.parse({
    ...draft,
    personOrFamilyLabel: draft.personOrFamilyLabel || '',
    id: options.id ?? crypto.randomUUID(),
    createdAt: (options.now ?? new Date()).toISOString(),
  });
}

export function createDevotionalExport(
  records: DevotionalRecord[],
  now = new Date(),
): DevotionalExport {
  return devotionalExportSchema.parse({
    schema: 'zioncore.private-devotional-export/v1',
    exportedAt: now.toISOString(),
    storage: 'temporary-in-memory-session',
    userInitiated: true,
    sharedCollectionIncluded: false,
    records,
  });
}
