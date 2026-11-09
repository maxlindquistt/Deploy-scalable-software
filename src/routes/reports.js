import { Router } from 'express'
import { getDb } from '../db.js'

const CLOUDS = ['cumulus', 'cirrus', 'stratus', 'nimbus', 'clear sky']

const router = Router()

router.post('/api/reports', async (req, res) => {
  const { cloud } = req.body

  if (!CLOUDS.includes(cloud)) {
    return res.status(400).json({ error: `cloud must be one of: ${CLOUDS.join(', ')}` })
  }

  // TODO: import getDb from '../db.js'. Build a report object
  // { cloud, message: req.body.message ?? '', createdAt: new Date() }, insert it
  // into the "reports" collection with getDb(), then respond 201 with the
  // inserted report (including its _id).
  const db = getDb()
  const report = {
    cloud,
    message: req.body.message ?? '',
    createdAt: new Date(),
  }
  const result = await db.collection('reports').insertOne(report)
  res.status(201).json({ ...report, _id: result.insertedId })
})

export default router
