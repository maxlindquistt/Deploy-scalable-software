import { Router } from 'express'
import health from './health.js'
import version from './version.js'

const router = Router()
router.use(health)
router.use(version)

export default router
