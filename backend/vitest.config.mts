import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    // Test-only values, set in process.env of every test file (they win over backend/.env):
    // the tests use the dedicated test DB (service postgres-test in docker-compose.yml), never the dev one
    env: {
      DATABASE_URL: 'postgresql://yogauser:yogapass@localhost:5433/yogastudio_test?schema=public',
      JWT_SECRET: 'test-secret',
    },
    // Runs once before all the test files: creates the tables in the test DB
    globalSetup: ['src/test/global-setup.ts'],
    // One file at a time: the integration tests share the same test DB and empty it before each test
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      // Listing the sources makes untested files show up at 0% instead of being ignored
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/server.ts', // bootstrap only: starts the server
        'src/dto/**', // Zod schemas / DTOs: not to be tested (consignes)
        'src/test/**', // test setup and helpers, not app code
      ],
      // `npm run test:coverage` fails if any indicator drops below 80%
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
  },
});
