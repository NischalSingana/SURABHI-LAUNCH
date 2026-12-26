import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createLaunch } from './server/launch.js'

// the shared countdown also runs inside `npm run dev` and `npm run preview`
const sharedCountdown = () => {
  const attach = (server) => {
    const launch = createLaunch()
    server.middlewares.use((req, res, next) => {
      if (!launch(req, res)) next()
    })
  }
  return { name: 'shared-countdown', configureServer: attach, configurePreviewServer: attach }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), sharedCountdown()],
  build: {
    rollupOptions: {
      // /trailer and /registrations have their own HTML files, so shared links show the right title
      input: ['index.html', 'trailer/index.html', 'registrations/index.html'],
    },
  },
})
