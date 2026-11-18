import jwt from 'jsonwebtoken'

export default function requireAuth(req, res, next) {
  const token = req.cookies.token

  if (!token) {
    return res.status(401).json({ error: 'login required' })
  }

  try {
    jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'login required' })
  }

  next()
}
