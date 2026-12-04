import { afterEach, describe, expect, it } from 'vitest';
import { closePool, getPool } from './db.js';

describe('getPool', () => {
  const original = process.env.DATABASE_URL;

  afterEach(async () => {
    await closePool();
    process.env.DATABASE_URL = original;
  });

  it('refuses to start without DATABASE_URL', () => {
    delete process.env.DATABASE_URL;
    expect(() => getPool()).toThrow('DATABASE_URL is not set');
  });

  it('creates a single pool from DATABASE_URL without connecting', () => {
    process.env.DATABASE_URL = 'postgres://user:test-secret@localhost:5432/test';
    expect(getPool()).toBe(getPool());
  });
});
