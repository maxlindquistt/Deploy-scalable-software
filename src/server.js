import express from 'express'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import router from './routes/index.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

export function createApp() {
    const app = express()

    app.use((req, res, next) => {
        res.set('X-Served-By', process.env.HOSTNAME ?? 'local')
        next()
    })

    app.use(express.static(join(__dirname, '..', 'public')))
    app.use(router)

    return app
}