import fs from 'fs';
import path from 'path';

const PLAYWRIGHT_ARTIFACTS_ROOT = path.resolve(process.cwd(), 'artifacts/tests/playwright/raw');

/**
 * Returns an absolute path under the Playwright artifact directory.
 * Creates intermediate directories so that tests can write files safely.
 */
export function playwrightArtifactPath(relativePath: string): string {
  const targetPath = path.resolve(PLAYWRIGHT_ARTIFACTS_ROOT, relativePath);
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  return targetPath;
}

/**
 * Ensures that the Playwright artifact directory exists before running tests.
 */
export function ensurePlaywrightArtifactsRoot(): void {
  fs.mkdirSync(PLAYWRIGHT_ARTIFACTS_ROOT, { recursive: true });
}

export { PLAYWRIGHT_ARTIFACTS_ROOT };
