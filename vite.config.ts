import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Unit tests for pure functions. `npm test` pins TZ to a zone with DST so day steps are exercised.
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
