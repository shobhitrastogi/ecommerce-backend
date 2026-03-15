const { pool }  = require('../../config/database')
const { redis } = require('../../config/redis')
const ApiError  = require('../../utils/ApiError')
const paginate  = require('../../utils/pagination')

const slugify = (str) =>
  str.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]/g, '')

const bustProductCache = async () => {
  const keys = await redis.keys('products:*')
  if (keys.length) await redis.del(...keys)
}

// ── Get all (paginated + filtered + cached) ─────────────────
const getAll = async ({ page, limit, category, status, search }) => {
  const cacheKey = `products:${page}:${limit}:${category}:${status}:${search}`
  const cached   = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const conditions = []
  const params     = []

  if (category) {
    params.push(category)
    conditions.push(`c.slug = $${params.length}`)
  }
  if (status) {
    params.push(status)
    conditions.push(`p.status = $${params.length}`)
  }
  if (search) {
    params.push(`%${search}%`)
    conditions.push(`p.name ILIKE $${params.length}`)
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  // Count query uses same params
  const countResult = await pool.query(
    `SELECT COUNT(*) FROM products p
     JOIN categories c ON c.id = p.category_id ${where}`,
    params
  )
  const total = parseInt(countResult.rows[0].count)

  // Pass existing param count so LIMIT/OFFSET use correct indices
  const paged = paginate(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${where} ORDER BY p.created_at DESC`,
    { page, limit },
    params.length      // ← fix: tell paginate how many params already exist
  )

  const { rows } = await pool.query(paged.query, [...params, ...paged.values])

  const result = { products: rows, pagination: paged.meta(total) }
  await redis.set(cacheKey, JSON.stringify(result), 'EX', 300)
  return result
}

// ── Get one by slug ─────────────────────────────────────────
const getBySlug = async (slug) => {
  const cacheKey = `products:slug:${slug}`
  const cached   = await redis.get(cacheKey)
  if (cached) return JSON.parse(cached)

  const { rows } = await pool.query(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.slug = $1`,
    [slug]
  )
  if (!rows.length) throw new ApiError(404, 'Product not found')

  await redis.set(cacheKey, JSON.stringify(rows[0]), 'EX', 300)
  return rows[0]
}

// ── Create ──────────────────────────────────────────────────
const create = async (fields) => {
  const { category_id, name, description, price, stock, status } = fields
  const slug = slugify(name)

  const { rows: catCheck } = await pool.query(
    'SELECT id FROM categories WHERE id = $1', [category_id]
  )
  if (!catCheck.length) throw new ApiError(404, 'Category not found')

  const { rows } = await pool.query(
    `INSERT INTO products (category_id, name, slug, description, price, stock, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [category_id, name, slug, description || null, price, stock || 0, status || 'active']
  )

  await bustProductCache()
  return rows[0]
}

// ── Update ──────────────────────────────────────────────────
const update = async (id, fields) => {
  const { rows: existing } = await pool.query(
    'SELECT * FROM products WHERE id = $1', [id]
  )
  if (!existing.length) throw new ApiError(404, 'Product not found')

  const p    = existing[0]
  const name = fields.name || p.name
  const slug = fields.name ? slugify(fields.name) : p.slug

  const { rows } = await pool.query(
    `UPDATE products
     SET category_id=$1, name=$2, slug=$3, description=$4,
         price=$5, stock=$6, status=$7
     WHERE id=$8 RETURNING *`,
    [
      fields.category_id  || p.category_id,
      name, slug,
      fields.description  ?? p.description,
      fields.price        ?? p.price,
      fields.stock        ?? p.stock,
      fields.status       || p.status,
      id,
    ]
  )

  await bustProductCache()
  return rows[0]
}

// ── Update images (called after upload) ────────────────────
const updateImages = async (id, imageUrls) => {
  const { rows } = await pool.query(
    'UPDATE products SET images = $1 WHERE id = $2 RETURNING *',
    [imageUrls, id]
  )
  if (!rows.length) throw new ApiError(404, 'Product not found')
  await bustProductCache()
  return rows[0]
}

// ── Delete ──────────────────────────────────────────────────
const remove = async (id) => {
  const { rows } = await pool.query(
    'DELETE FROM products WHERE id = $1 RETURNING id', [id]
  )
  if (!rows.length) throw new ApiError(404, 'Product not found')
  await bustProductCache()
}

module.exports = { getAll, getBySlug, create, update, updateImages, remove }