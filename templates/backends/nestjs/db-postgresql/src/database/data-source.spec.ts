import { dataSourceOptions } from './data-source.js';

describe('dataSourceOptions', () => {
  const original = process.env.DATABASE_URL;
  afterEach(() => {
    process.env.DATABASE_URL = original;
  });

  it('reads the connection string from DATABASE_URL and never auto-syncs the schema', () => {
    process.env.DATABASE_URL = 'postgres://user:test-secret@localhost:5432/test';
    const options = dataSourceOptions();
    expect(options.type).toBe('postgres');
    expect((options as { url?: string }).url).toBe('postgres://user:test-secret@localhost:5432/test');
    expect(options.synchronize).toBe(false);
  });
});
