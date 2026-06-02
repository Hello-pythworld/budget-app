import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import 'dotenv/config'
import authRoutes from './routes/authRoutes'
import accountRoutes from './routes/accountRoutes'
import transactionRoutes from './routes/transactionRoutes'
import categoryRoutes from './routes/categoryRoutes'
import budgetRoutes from './routes/budgetRoutes'
import statisticsRoutes from './routes/statisticsRoutes'

const app = express()
const PORT = process.env.PORT || 4000

// Middleware
app.use(helmet())
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// API routes
app.use('/api/v1/auth', authRoutes)
app.use('/api/v1/accounts', accountRoutes)
app.use('/api/v1/transactions', transactionRoutes)
app.use('/api/v1/categories', categoryRoutes)
app.use('/api/v1/budgets', budgetRoutes)
app.use('/api/v1/statistics', statisticsRoutes)

// 영수증 파일 서빙
app.use('/uploads', express.static('uploads'))

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Not Found',
    code: 'NOT_FOUND'
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`)
  console.log(`✓ API: http://localhost:${PORT}/api/v1`)
})
