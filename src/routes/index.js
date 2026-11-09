import { Router } from 'express'
import health from './health.js'
import version from './version.js'
import reports from './reports.js'

const router = Router()
router.use(health)
router.use(version)
router.use(reports)

export default router
