import { Router } from 'express'
import health from './health.js'
import version from './version.js'
import reports from './reports.js'
import auth from './auth.js'

const router = Router()
router.use(health)
router.use(version)
router.use(reports)
router.use(auth)

export default router
