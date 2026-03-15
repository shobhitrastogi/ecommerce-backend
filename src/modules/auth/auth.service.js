const bcrypt  = require('bcryptjs')
const { pool } = require('../../config/database')
const { redis } = require('../../config/redis')
const ApiError  = require('../../utils/ApiError')
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../utils/jwt')

const SALT_ROUNDS = 12

// ── Register ────────────────────────────────────────────────
const register = async ({ name, email, password }) => {
  const { rows: existing } = await pool.query(
    'SELECT id FROM users WHERE email = $1',
    [email]
  )
  if (existing.length > 0) throw new ApiError(409, 'Email already registered')

  const hashed = await bcrypt.hash(password, SALT_ROUNDS)

  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, role, is_verified, created_at`,
    [name, email, hashed]
  )

  const user = rows[0]

  const accessToken  = generateAccessToken({ id: user.id, role: user.role })
  const refreshToken = generateRefreshToken({ id: user.id, role: user.role })

  // Store refresh token in DB
  await pool.query(
    'UPDATE users SET refresh_token = $1 WHERE id = $2',
    [refreshToken, user.id]
  )

  return { user, accessToken, refreshToken }
}

// ── Login ───────────────────────────────────────────────────
const login = async ({ email, password }) => {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE email = $1',
    [email]
  )
  if (rows.length === 0) throw new ApiError(401, 'Invalid email or password')

  const user = rows[0]
  const match = await bcrypt.compare(password, user.password)
  if (!match) throw new ApiError(401, 'Invalid email or password')

  const accessToken  = generateAccessToken({ id: user.id, role: user.role })
  const refreshToken = generateRefreshToken({ id: user.id, role: user.role })

  await pool.query(
    'UPDATE users SET refresh_token = $1 WHERE id = $2',
    [refreshToken, user.id]
  )

  const { password: _, refresh_token: __, ...safeUser } = user
  return { user: safeUser, accessToken, refreshToken }
}

// ── Refresh Token ───────────────────────────────────────────
const refresh = async (token) => {
  if (!token) throw new ApiError(401, 'Refresh token missing')

  const decoded = verifyRefreshToken(token)

  const { rows } = await pool.query(
    'SELECT * FROM users WHERE id = $1 AND refresh_token = $2',
    [decoded.id, token]
  )
  if (rows.length === 0) throw new ApiError(401, 'Invalid refresh token')

  const user = rows[0]

  const newAccessToken  = generateAccessToken({ id: user.id, role: user.role })
  const newRefreshToken = generateRefreshToken({ id: user.id, role: user.role })

  await pool.query(
    'UPDATE users SET refresh_token = $1 WHERE id = $2',
    [newRefreshToken, user.id]
  )

  return { accessToken: newAccessToken, refreshToken: newRefreshToken }
}

// ── Logout ──────────────────────────────────────────────────
const logout = async (userId, accessToken) => {
  // Blacklist the access token in Redis until it expires
  await redis.set(`bl:${accessToken}`, '1', 'EX', 60 * 15)  // 15 min TTL

  // Clear refresh token from DB
  await pool.query(
    'UPDATE users SET refresh_token = NULL WHERE id = $1',
    [userId]
  )
}

// ── Get Me ──────────────────────────────────────────────────
const getMe = async (userId) => {
  const { rows } = await pool.query(
    `SELECT id, name, email, role, is_verified, avatar_url, created_at
     FROM users WHERE id = $1`,
    [userId]
  )
  if (rows.length === 0) throw new ApiError(404, 'User not found')
  return rows[0]
}

module.exports = { register, login, refresh, logout, getMe }