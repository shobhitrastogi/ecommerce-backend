require('dotenv').config()
const express      = require('express')
const cors         = require('cors')
const helmet       = require('helmet')
const morgan       = require('morgan')
const cookieParser = require('cookie-parser')

const errorHandler = require('./middlewares/errorHandler')

const app = express()

// ── Security & Parsing ─────────────────────────────────────
app.use(helmet())
app.use(cors({
  origin:      process.env.CLIENT_URL || '*',
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())

// ── Logging ────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'))
}

// ── Health check ───────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() })
})

// ── Routes (we'll mount these in Step 5+) ──────────────────
app.use('/api/v1/auth',       require('./modules/auth/auth.routes'))
// app.use('/api/v1/users',      require('./modules/users/users.routes'))
app.use('/api/v1/products',   require('./modules/products/products.routes'))
app.use('/api/v1/categories', require('./modules/categories/categories.routes'))
// app.use('/api/v1/cart',       require('./modules/cart/cart.routes'))
// app.use('/api/v1/orders',     require('./modules/orders/orders.routes'))
// app.use('/api/v1/payments',   require('./modules/payments/payments.routes'))

// ── 404 ────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' })
})

// ── Global error handler ───────────────────────────────────
app.use(errorHandler)

module.exports = app


