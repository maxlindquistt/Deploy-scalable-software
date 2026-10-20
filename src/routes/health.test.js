import { test } from 'node:test'
import assert from 'node:assert'
import { createServer } from 'node:http'
import { createApp } from '../server.js'

test('GET /health responds with status ok', async () => {
    const server = createServer(createApp()).listen(0)

    try {
        const { port } = server.address()
        const res = await fetch(`http://localhost:${port}/health`)
        const body = await res.json()

        assert.strictEqual(res.status, 200)
        assert.strictEqual(body.status, 'ok')
    } finally {
        server.close()
    }
})