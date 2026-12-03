import { execSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

// Runs once, before any test file: creates (or updates) the tables of the test DB from prisma/schema.prisma.
// `db push` rather than `migrate`: prisma/migrations/ is not versioned in this repo.
export const setup = (project: TestProject): void => {
  execSync('npx prisma db push --skip-generate', {
    // Same DATABASE_URL as the tests (vitest.config.mts), so the dev DB is never touched
    env: { ...process.env, DATABASE_URL: project.config.env.DATABASE_URL },
    stdio: 'inherit',
  });
};
