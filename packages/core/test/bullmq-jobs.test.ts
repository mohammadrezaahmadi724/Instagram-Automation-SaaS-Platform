import { describe, expect, it } from 'vitest';
import { bullmqEntityJobId, isBullmqDuplicateJobError } from '../src/bullmq-jobs.js';

describe('bullmqEntityJobId', () => {
  it('uses the entity id without colon prefix', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(bullmqEntityJobId(id)).toBe(id);
    expect(bullmqEntityJobId(id)).not.toContain(':');
  });
});

describe('isBullmqDuplicateJobError', () => {
  it('detects duplicate job errors', () => {
    expect(isBullmqDuplicateJobError(new Error('Job 1 already exists'))).toBe(true);
    expect(isBullmqDuplicateJobError(new Error('other'))).toBe(false);
  });
});