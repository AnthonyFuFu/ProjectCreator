import * as matchers from '@testing-library/jest-dom/matchers';
import type { TestingLibraryMatchers } from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';
import { afterEach, expect } from 'vitest';

// Register matchers on *this* workspace's vitest instance explicitly. The
// `@testing-library/jest-dom/vitest` entry imports `vitest` by bare name,
// which in this npm-workspaces repo can resolve to the server's (hoisted)
// vitest copy instead of web's.
expect.extend(matchers);

declare module 'vitest' {
  // Must match vitest's own `Assertion<R, T>` signature; `R` is the matcher
  // return type (void, or Promise<void> for `.resolves`/`.rejects`).
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
  interface Assertion<R, T> extends TestingLibraryMatchers<typeof expect.stringContaining, R> {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends TestingLibraryMatchers<unknown, unknown> {}
}

afterEach(() => cleanup());
