import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const local = '/opt/pw-browsers/chromium'
const launchOptions = { args: ['--enable-unsafe-swiftshader'], ...(existsSync(local) ? { executablePath: local } : {}) }

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  use: { baseURL: 'http://localhost:4173/', contextOptions: { reducedMotion: 'reduce' }, launchOptions },
  webServer: { command: 'npx vite preview site --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: !process.env['CI'] },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions } },
    { name: 'celular', use: { ...devices['Pixel 7'], launchOptions } },
  ],
})
