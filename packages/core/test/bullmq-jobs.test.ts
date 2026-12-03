import { describe, expect, it } from 'vitest';
import {
  bullmqEntityJobId,
  dmFollowUpBullmqJobId,
  isBullmqDuplicateJobError,
} from '../src/bullmq-jobs.js';

describe('bullmqEntityJobId', () => {
  it('uses the entity id without colon prefix', () => {
    const id = '550e8400-e29b-41d4-a716-446655440000';
    expect(bullmqEntityJobId(id)).toBe(id);
    expect(bullmqEntityJobId(id)).not.toContain(':');
  });

  it('throws when id contains a colon', () => {
    expect(() => bullmqEntityJobId('email:bad')).toThrow(/must not contain/);
  });
});

describe('dmFollowUpBullmqJobId', () => {
  it('builds a stable id without colons', () => {
    const id = dmFollowUpBullmqJobId('rule', 'igsid', 'evt');
    expect(id).toBe('followup-rule-igsid-evt');
    expect(id).not.toContain(':');
  });
});

describe('isBullmqDuplicateJobError', () => {
  it('detects duplicate job errors', () => {
    expect(isBullmqDuplicateJobError(new Error('Job 1 already exists'))).toBe(true);
    expect(isBullmqDuplicateJobError(new Error('other'))).toBe(false);
  });
});