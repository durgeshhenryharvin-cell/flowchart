// Express + MongoDB backend for the Henry Harvin org chart.
// Stores the whole org model as a single document { _id: 'main', core, updatedAt }.

import express from 'express'
import cors from 'cors'
import { MongoClient } from 'mongodb'

const PORT = process.env.PORT || 4000
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017'
const DB_NAME = process.env.DB_NAME || 'henryharvin'
const COLLECTION = 'org'
const DOC_ID = 'main'

const app = express()
app.use(cors())
app.use(express.json({ limit: '4mb' }))

let collection = null

async function connect() {
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 4000 })
  await client.connect()
  collection = client.db(DB_NAME).collection(COLLECTION)
  console.log(`✅ MongoDB connected → ${MONGODB_URI}/${DB_NAME}.${COLLECTION}`)
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, db: collection ? 'connected' : 'disconnected' })
})

// Read the org document (returns { core: null } if nothing stored yet)
app.get('/api/org', async (_req, res) => {
  try {
    if (!collection) return res.status(503).json({ error: 'db not connected' })
    const doc = await collection.findOne({ _id: DOC_ID })
    res.json({ core: doc ? doc.core : null, updatedAt: doc ? doc.updatedAt : null })
  } catch (e) {
    console.error('GET /api/org', e)
    res.status(500).json({ error: e.message })
  }
})

// Create / replace the org document
app.put('/api/org', async (req, res) => {
  try {
    if (!collection) return res.status(503).json({ error: 'db not connected' })
    const core = req.body && req.body.core
    if (!core || !Array.isArray(core.departments)) {
      return res.status(400).json({ error: 'invalid core payload' })
    }
    const updatedAt = new Date().toISOString()
    await collection.updateOne(
      { _id: DOC_ID },
      { $set: { core, updatedAt } },
      { upsert: true }
    )
    res.json({ ok: true, updatedAt })
  } catch (e) {
    console.error('PUT /api/org', e)
    res.status(500).json({ error: e.message })
  }
})

// Delete the stored org (used by "Reset to default")
app.delete('/api/org', async (_req, res) => {
  try {
    if (!collection) return res.status(503).json({ error: 'db not connected' })
    await collection.deleteOne({ _id: DOC_ID })
    res.json({ ok: true })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

connect()
  .then(() => app.listen(PORT, () => console.log(`🚀 API listening on http://localhost:${PORT}`)))
  .catch((e) => {
    console.error('❌ Could not connect to MongoDB:', e.message)
    console.error('   Start MongoDB (e.g. `sudo systemctl start mongod`) or set MONGODB_URI to a running instance.')
    // Still start the server so /api/health reports disconnected instead of the app hanging.
    app.listen(PORT, () => console.log(`🚀 API listening (DB offline) on http://localhost:${PORT}`))
  })
