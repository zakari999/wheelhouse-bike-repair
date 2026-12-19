import { createDefaultEsmPreset } from 'ts-jest';

/** @type {import("jest").Config} */
export default {
  ...createDefaultEsmPreset(),
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.test.ts']
};
