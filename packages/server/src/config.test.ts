import { describe, it, expect } from 'vitest';
import { envBoolean } from './config.js';

describe('envBoolean', () => {
  it('reads "false" and "0" as false', () => {
    const schema = envBoolean(true);
    expect(schema.parse('false')).toBe(false);
    expect(schema.parse('0')).toBe(false);
    expect(schema.parse('FALSE')).toBe(false);
  });

  it('reads "true" and "1" as true', () => {
    const schema = envBoolean(false);
    expect(schema.parse('true')).toBe(true);
    expect(schema.parse('1')).toBe(true);
  });

  it('uses the default when unset or empty', () => {
    expect(envBoolean(true).parse(undefined)).toBe(true);
    expect(envBoolean(false).parse('')).toBe(false);
  });

  it('rejects values that are not booleans', () => {
    expect(() => envBoolean(false).parse('maybe')).toThrow();
  });
});
