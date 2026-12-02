import { createClient } from 'redis'

const url = process.env.REDIS_URL ?? 'redis://localhost:6379'
const client = createClient({
  url,
  // Give up after about 10 seconds instead of retrying forever.
  socket: { reconnectStrategy: (retries) => (retries >= 20 ? false : 500) },
})
client.on('error', (err) => console.error(`Redis error: ${err.message}`))

let connected = false

export async function connectRedis() {
  try {
    await client.connect()
  } catch (err) {
    console.error(
      `Cannot connect to Redis at ${url}. Is the container running? (docker start redis, or docker compose up -d)`,
    )
    throw err
  }
  connected = true
  return client
}

export function getRedis() {
  if (!connected) {
    throw new Error('Redis not connected — call connectRedis() first')
  }
  return client
}

export async function closeRedis() {
  await client.quit()
}
