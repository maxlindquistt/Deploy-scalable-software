import { test, before, after } from 'node:test'
import assert from 'node:assert'
import { createServer } from 'node:http'
import { createApp } from '../server.js'
import { connectDb, closeDb } from '../db.js'
import { connectRedis, closeRedis } from '../redis.js'

let cookie

before(async () => {
  await connectDb()
  await connectRedis()

  const server = createServer(createApp()).listen(0)
  const { port } = server.address()
  const res = await fetch(`http://localhost:${port}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: process.env.SITE_PASSWORD }),
  })
  cookie = res.headers.get('set-cookie')
  server.close()
})

after(async () => {
  await closeDb()
  await closeRedis()
})

test('POST /api/reports stores a report and echoes it back', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ cloud: 'cumulus', message: 'Fluffy today' }),
    })
    const body = await res.json()

    assert.strictEqual(res.status, 201)
    assert.strictEqual(body.cloud, 'cumulus')
    assert.ok(body._id)
  } finally {
    server.close()
  }
})

test('POST /api/reports rejects an unknown cloud type', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ cloud: 'death star' }),
    })

    assert.strictEqual(res.status, 400)
  } finally {
    server.close()
  }
})

test('GET /api/reports returns stored reports, newest first', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const marker = `test-${Date.now()}`

    await fetch(`http://localhost:${port}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ cloud: 'stratus', message: marker }),
    })

    const res = await fetch(`http://localhost:${port}/api/reports`)
    const body = await res.json()

    assert.strictEqual(res.status, 200)
    assert.ok(Array.isArray(body))
    assert.strictEqual(body[0].message, marker)
  } finally {
    server.close()
  }
})

test('GET /api/reports/count reflects reports actually stored', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const beforeRes = await fetch(`http://localhost:${port}/api/reports/count`)
    const before = await beforeRes.json()

    await fetch(`http://localhost:${port}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ cloud: 'nimbus' }),
    })

    const afterRes = await fetch(`http://localhost:${port}/api/reports/count`)
    const after = await afterRes.json()

    assert.strictEqual(afterRes.status, 200)
    assert.strictEqual(after.count, before.count + 1)
  } finally {
    server.close()
  }
})
