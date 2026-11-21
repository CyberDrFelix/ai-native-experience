import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { rollupOptions: { input: { main: 'index.html', v2: 'v2/index.html', v3: 'v3/index.html', v3Finance: 'v3/briefings/finance/index.html', v3Sales: 'v3/briefings/sales/index.html', v3Analyst: 'v3/briefings/analyst/index.html', university: 'university/index.html', universityV2: 'university/v2/index.html' } } },
  test: { environment: 'jsdom', setupFiles: './src/test/setup.ts' },
})
