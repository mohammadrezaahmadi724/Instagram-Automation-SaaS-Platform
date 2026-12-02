import { describe, expect, it } from 'vitest';
import { countSmsParts, detectSmsEncoding } from '../src/sms-length';

describe('sms-length', () => {
  it('detects UCS-2 for Persian', () => {
    expect(detectSmsEncoding('سلام')).toBe('UCS-2');
  });

  it('counts UCS-2 single and multipart boundaries', () => {
    const one = 'ا'.repeat(70);
    expect(countSmsParts(one).parts).toBe(1);
    const over = 'ا'.repeat(71);
    expect(countSmsParts(over).parts).toBe(2);
    const two = 'ا'.repeat(134);
    expect(countSmsParts(two).parts).toBe(2);
    const three = 'ا'.repeat(135);
    expect(countSmsParts(three).parts).toBe(3);
  });

  it('counts GSM-7 ascii', () => {
    expect(countSmsParts('hello').encoding).toBe('GSM-7');
    const long = 'a'.repeat(160);
    expect(countSmsParts(long).parts).toBe(1);
    expect(countSmsParts('a'.repeat(161)).parts).toBe(2);
  });
});