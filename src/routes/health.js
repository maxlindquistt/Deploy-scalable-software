import { Router } from 'express'

const router = Router()

router.get('/health', (req, res) => {
    // TODO: respond with JSON: { status: 'ok', timestamp: <ISO string>, uptime: <seconds the process has been running> }
    res.json({ status: 'ok', timestamp: new Date().toISOString(), uptime: process.uptime() })
})

export default router