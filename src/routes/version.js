import { Router } from 'express'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))

const router = Router()

router.get('/api/version', (req, res) => {
  res.json({ version: pkg.version })
})

export default router
