import { MongoClient } from 'mongodb'

const uri = process.env.MONGODB_URI ?? 'mongodb://localhost:27017'
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 })

let db

export async function connectDb() {
  try {
    await client.connect()
  } catch (err) {
    console.error(
      `Cannot connect to MongoDB at ${uri}. Is the container running? (docker start mongo, or docker compose up -d)`,
    )
    throw err
  }
  db = client.db('cloudbook')
  return db
}

export function getDb() {
  if (!db) {
    throw new Error('Database not connected — call connectDb() first')
  }
  return db
}

export async function closeDb() {
  await client.close()
}
