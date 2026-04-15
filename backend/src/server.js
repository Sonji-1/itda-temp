import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'

dotenv.config()

const app = express()
const host = process.env.HOST || '127.0.0.1'
const port = Number(process.env.PORT || 4000)
const allowedOrigins = (
  process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`))
    }
  })
)

app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'backend',
    time: new Date().toISOString()
  })
})

app.get('/api/message', (_req, res) => {
  res.json({
    message: 'Hello from backend',
    env: process.env.NODE_ENV || 'development'
  })
})

app.use((err, _req, res, _next) => {
  res.status(500).json({
    status: 'error',
    message: err.message
  })
})

app.listen(port, host, () => {
  console.log(`Backend server running at http://${host}:${port}`)
})
