import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  grep: /@mocks/,
  grepInvert: undefined,
  use: { ...base.use, baseURL: 'http://localhost:5174' },
  webServer: {
    command: 'corepack pnpm dev --port 5174',
    url: 'http://localhost:5174',
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VITE_MOCKS: 'true' },
  },
})
