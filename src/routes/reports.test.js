import { test, before, after } from 'node:test'
import assert from 'node:assert'
import { createServer } from 'node:http'
import { createApp } from '../server.js'
import { connectDb, closeDb } from '../db.js'

before(async () => {
    await connectDb()
})

after(async () => {
    await closeDb()
})

test('POST /api/reports stores a report and echoes it back', async () => {
    const server = createServer(createApp()).listen(0)

    try {
        const { port } = server.address()
        const res = await fetch(`http://localhost:${port}/api/reports`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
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
            headers: { 'Content-Type': 'application/json' },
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
            headers: { 'Content-Type': 'application/json' },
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
