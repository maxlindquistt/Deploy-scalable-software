import express from 'express'
import cookieParser from 'cookie-parser'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import router from './routes/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

export function createApp() {
  const app = express()
  // The container only ever sees traffic forwarded by Caddy on the same
  // host, so trusting exactly one hop is safe and gives req.ip/req.protocol
  // the real client values instead of Caddy's.
  app.set('trust proxy', 1)

  app.use((req, res, next) => {
    res.set('X-Served-By', process.env.HOSTNAME ?? 'local')
    next()
  })

  app.use(express.json())
  app.use(cookieParser())
  app.use(express.static(join(__dirname, '..', 'public')))
  app.use(router)

  return app
}
