const { redis } = require('../../config/redis')
const { pool }  = require('../../config/database')
const ApiError  = require('../../utils/ApiError')

const cartKey = (userId) => `cart:${userId}`
const CART_TTL = 60 * 60 * 24 * 7  // 7 days

// ── Get cart ────────────────────────────────────────────────
const getCart = async (userId) => {
  const data = await redis.hgetall(cartKey(userId))

  if (!data || Object.keys(data).length === 0) {
    return { items: [], total: 0, itemCount: 0 }
  }

  // Fetch current prices from DB for accuracy
  const productIds = Object.keys(data)
  const { rows } = await pool.query(
    `SELECT id, name, price, stock, images, status
     FROM products WHERE id = ANY($1::uuid[])`,
    [productIds]
  )

  const productMap = {}
  rows.forEach((p) => (productMap[p.id] = p))

  let total = 0
  const items = []

  for (const [productId, qty] of Object.entries(data)) {
    const product  = productMap[productId]
    if (!product) continue  // product deleted, skip

    const quantity = parseInt(qty)
    const subtotal = parseFloat(product.price) * quantity
    total += subtotal

    items.push({
      productId,
      name:      product.name,
      price:     parseFloat(product.price),
      quantity,
      subtotal:  parseFloat(subtotal.toFixed(2)),
      image:     product.images?.[0] || null,
      inStock:   product.stock >= quantity,
    })
  }

  return {
    items,
    total:      parseFloat(total.toFixed(2)),
    itemCount:  items.reduce((sum, i) => sum + i.quantity, 0),
  }
}

// ── Add or update item ──────────────────────────────────────
const addItem = async (userId, { productId, quantity }) => {
  // Validate product exists and has enough stock
  const { rows } = await pool.query(
    'SELECT id, stock, status FROM products WHERE id = $1',
    [productId]
  )

  if (!rows.length)             throw new ApiError(404, 'Product not found')
  if (rows[0].status !== 'active') throw new ApiError(400, 'Product is not available')

  // Get current quantity in cart
  const existing = await redis.hget(cartKey(userId), productId)
  const current  = existing ? parseInt(existing) : 0
  const newQty   = current + quantity

  if (newQty > rows[0].stock) {
    throw new ApiError(400, `Only ${rows[0].stock} units available`)
  }

  await redis.hset(cartKey(userId), productId, newQty)
  await redis.expire(cartKey(userId), CART_TTL)

  return getCart(userId)
}

// ── Update item quantity ────────────────────────────────────
const updateItem = async (userId, productId, quantity) => {
  const exists = await redis.hexists(cartKey(userId), productId)
  if (!exists) throw new ApiError(404, 'Item not in cart')

  if (quantity <= 0) {
    await redis.hdel(cartKey(userId), productId)
  } else {
    const { rows } = await pool.query(
      'SELECT stock FROM products WHERE id = $1', [productId]
    )
    if (quantity > rows[0].stock) {
      throw new ApiError(400, `Only ${rows[0].stock} units available`)
    }
    await redis.hset(cartKey(userId), productId, quantity)
  }

  await redis.expire(cartKey(userId), CART_TTL)
  return getCart(userId)
}

// ── Remove single item ──────────────────────────────────────
const removeItem = async (userId, productId) => {
  await redis.hdel(cartKey(userId), productId)
  return getCart(userId)
}

// ── Clear entire cart ───────────────────────────────────────
const clearCart = async (userId) => {
  await redis.del(cartKey(userId))
  return { items: [], total: 0, itemCount: 0 }
}

module.exports = { getCart, addItem, updateItem, removeItem, clearCart }