const { pool }  = require('../../config/database')
const { redis } = require('../../config/redis')
const ApiError  = require('../../utils/ApiError')

const CACHE_KEY = 'categories:all'
const CACHE_TTL = 60 * 60   // 1 hour

// ── Helper: slugify ─────────────────────────────────────────
const slugify = (str) =>
  str.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '')

// ── Get all (Redis cached) ──────────────────────────────────
const getAll = async () => {
  const cached = await redis.get(CACHE_KEY)
  if (cached) return JSON.parse(cached)

  const { rows } = await pool.query(
    'SELECT * FROM categories ORDER BY name ASC'
  )

  await redis.set(CACHE_KEY, JSON.stringify(rows), 'EX', CACHE_TTL)
  return rows
}

// ── Get one by slug ─────────────────────────────────────────
const getBySlug = async (slug) => {
  const { rows } = await pool.query(
    'SELECT * FROM categories WHERE slug = $1',
    [slug]
  )
  if (!rows.length) throw new ApiError(404, 'Category not found')
  return rows[0]
}

// ── Create ──────────────────────────────────────────────────
const create = async ({ name, description, image_url }) => {
  const slug = slugify(name)

  const { rows } = await pool.query(
    `INSERT INTO categories (name, slug, description, image_url)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name, slug, description || null, image_url || null]
  )

  await redis.del(CACHE_KEY)   // bust cache
  return rows[0]
}

// ── Update ──────────────────────────────────────────────────
const update = async (id, fields) => {
  const { rows: existing } = await pool.query(
    'SELECT * FROM categories WHERE id = $1', [id]
  )
  if (!existing.length) throw new ApiError(404, 'Category not found')

  const current = existing[0]
  const name      = fields.name        || current.name
  const slug      = fields.name ? slugify(fields.name) : current.slug
  const desc      = fields.description ?? current.description
  const image_url = fields.image_url   ?? current.image_url

  const { rows } = await pool.query(
    `UPDATE categories
     SET name=$1, slug=$2, description=$3, image_url=$4
     WHERE id=$5 RETURNING *`,
    [name, slug, desc, image_url, id]
  )

  await redis.del(CACHE_KEY)
  return rows[0]
}

// ── Delete ──────────────────────────────────────────────────
const remove = async (id) => {
  const { rows } = await pool.query(
    'DELETE FROM categories WHERE id = $1 RETURNING id', [id]
  )
  if (!rows.length) throw new ApiError(404, 'Category not found')
  await redis.del(CACHE_KEY)
}

module.exports = { getAll, getBySlug, create, update, remove }