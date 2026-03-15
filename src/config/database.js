const { Pool } = require('pg')

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 20,                 // max connections in pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error', err)
  process.exit(-1)
})

const connectDB = async () => {
  const client = await pool.connect()
  console.log(`✅ PostgreSQL connected → ${process.env.DB_NAME}`)
  client.release()
}

module.exports = { pool, connectDB }