import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const local = '/opt/pw-browsers/chromium'
const launchOptions = { args: ['--enable-unsafe-swiftshader'], ...(existsSync(local) ? { executablePath: local } : {}) }

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  workers: process.env['CI'] ? 4 : 2,
  use: { baseURL: 'http://localhost:4173/', contextOptions: { reducedMotion: 'reduce' }, launchOptions },
  webServer: { command: 'npx vite preview site --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: !process.env['CI'] },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions } },
    { name: 'celular', use: { ...devices['Pixel 7'], launchOptions } },
    { name: 'celular-deitado', use: { ...devices['Pixel 7 landscape'], launchOptions } },
    // Safari e todo navegador do iPhone usam WebKit; Firefox usa Gecko. Rodam no CI, onde os dois estão instalados.
    ...(process.env['CI'] ? [
      { name: 'iphone', use: { ...devices['iPhone 15'], launchOptions: {} } },
      { name: 'iphone-deitado', use: { ...devices['iPhone 15 landscape'], launchOptions: {} } },
      { name: 'firefox-celular', use: { ...devices['Desktop Firefox'], viewport: { width: 412, height: 839 }, hasTouch: true, launchOptions: { firefoxUserPrefs: { 'webgl.force-enabled': true } } } },
    ] : []),
  ],
})
