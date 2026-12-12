import { defineConfig } from '@cloudflare/config/public'
export default defineConfig({
  worker: {
    name:'time-traveler',
    compatibilityDate:'2026-12-09',
    workersDev:true,
    assets:{htmlHandling:'force-trailing-slash',notFoundHandling:'404-page'}
  }
})
