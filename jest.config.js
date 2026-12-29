
export default {
  testEnvironment: "node",

  // Find all E2E test files
  testMatch: [
    "**/tests/e2e/**/*.e2e.test.js"
  ],

  // Run setup before the test files
  setupFilesAfterEnv: [
    "<rootDir>/tests/setup.js"
  ],

  // ESM configuration
  transform: {},

  // Maximum time for each test
  testTimeout: 30000,

  // Show test results clearly
  verbose: true
};
