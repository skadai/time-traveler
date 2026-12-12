import { defineConfig } from '@cloudflare/config/public'
export default defineConfig({
  worker: {
    name:'time-traveler',
    compatibilityDate:'2026-12-09',
    workersDev:true, domains:['time-traveler.chengshu.space'],
    assets:{htmlHandling:'force-trailing-slash',notFoundHandling:'404-page'}
  }
})
