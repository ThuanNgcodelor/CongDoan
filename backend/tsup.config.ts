import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts', 'src/database/migrate.ts', 'src/scripts/tao-quan-tri.ts'],
  format: ['esm'],
  target: 'node22',
  platform: 'node',
  outDir: 'dist',
  clean: true,
  sourcemap: true,
  // Gói workspace @cfc/shared là TypeScript nguồn → đóng gói vào bundle
  noExternal: ['@cfc/shared'],
});
