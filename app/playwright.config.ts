import { defineConfig, devices } from '@playwright/test'

/**
 * Testes que abrem o app num navegador e clicam como uma pessoa (etapa 9, 17/12/2026).
 * Versão fixa 1.65.1: usa os navegadores que já estão no Mac (baixados para o Our Tree).
 * Rodar: npm run test:e2e --prefix app
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    // NIMBO_URL testa o site no ar, ex.: NIMBO_URL=https://monikepereira.github.io/nimbo/ npm run test:e2e
    baseURL: process.env.NIMBO_URL ?? 'http://localhost:5185/',
    trace: 'retain-on-failure',
  },
  // Usa o servidor de teste se já estiver ligado; senão, liga um.
  webServer: process.env.NIMBO_URL ? undefined : {
    command: 'npm run dev',
    url: 'http://localhost:5185',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'computador · Chrome', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'computador · Firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } } },
    { name: 'celular · Safari', use: { ...devices['iPhone 13'] } },
    { name: 'celular · Chrome', use: { ...devices['Pixel 7'] } },
  ],
})
