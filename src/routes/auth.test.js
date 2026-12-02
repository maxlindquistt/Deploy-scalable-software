import { test } from 'node:test'
import assert from 'node:assert'
import { createServer } from 'node:http'
import { createApp } from '../server.js'

test('POST /api/login succeeds with the right password and sets a cookie', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: process.env.SITE_PASSWORD }),
    })

    assert.strictEqual(res.status, 204)
    assert.match(res.headers.get('set-cookie') ?? '', /^token=.+; HttpOnly/)
  } finally {
    server.close()
  }
})

test('POST /api/login rejects the wrong password', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'definitely-wrong' }),
    })

    assert.strictEqual(res.status, 401)
  } finally {
    server.close()
  }
})

test('POST /api/login rejects everyone when SITE_PASSWORD is not set', async () => {
  const saved = process.env.SITE_PASSWORD
  delete process.env.SITE_PASSWORD
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })

    assert.strictEqual(res.status, 401)
  } finally {
    server.close()
    process.env.SITE_PASSWORD = saved
  }
})

test('POST /api/reports rejects requests without a login cookie', async () => {
  const server = createServer(createApp()).listen(0)

  try {
    const { port } = server.address()
    const res = await fetch(`http://localhost:${port}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cloud: 'cumulus' }),
    })

    assert.strictEqual(res.status, 401)
  } finally {
    server.close()
  }
})
