const svc          = require('./cart.service')
const ApiResponse  = require('../../utils/ApiResponse')
const asyncHandler = require('../../utils/asyncHandler')

const getCart = asyncHandler(async (req, res) => {
  const data = await svc.getCart(req.user.id)
  res.json(new ApiResponse(200, data))
})

const addItem = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body
  if (!productId) throw new (require('../../utils/ApiError'))(400, 'productId is required')
  const data = await svc.addItem(req.user.id, { productId, quantity: parseInt(quantity) })
  res.json(new ApiResponse(200, data, 'Item added to cart'))
})

const updateItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body
  const data = await svc.updateItem(req.user.id, req.params.productId, parseInt(quantity))
  res.json(new ApiResponse(200, data, 'Cart updated'))
})

const removeItem = asyncHandler(async (req, res) => {
  const data = await svc.removeItem(req.user.id, req.params.productId)
  res.json(new ApiResponse(200, data, 'Item removed from cart'))
})

const clearCart = asyncHandler(async (req, res) => {
  const data = await svc.clearCart(req.user.id)
  res.json(new ApiResponse(200, data, 'Cart cleared'))
})

module.exports = { getCart, addItem, updateItem, removeItem, clearCart }