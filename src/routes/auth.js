import { Router } from 'express'
import jwt from 'jsonwebtoken'

const router = Router()

router.post('/api/login', (req, res) => {
  const expected = process.env.SITE_PASSWORD

  // An unset or empty SITE_PASSWORD must never let anyone in, not even with
  // an empty password.
  if (!expected || req.body?.password !== expected) {
    return res.status(401).json({ error: 'wrong password' })
  }

  const token = jwt.sign({}, process.env.JWT_SECRET, { expiresIn: '7d' })
  res.cookie('token', token, { httpOnly: true, sameSite: 'lax' })
  res.status(204).end()
})

export default router
