const svc          = require('./products.service')
const ApiResponse  = require('../../utils/ApiResponse')
const asyncHandler = require('../../utils/asyncHandler')

const getAll = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, category, status, search } = req.query
  const data = await svc.getAll({ page, limit, category, status, search })
  res.json(new ApiResponse(200, data))
})

const getBySlug = asyncHandler(async (req, res) => {
  const data = await svc.getBySlug(req.params.slug)
  res.json(new ApiResponse(200, data))
})

const create = asyncHandler(async (req, res) => {
  const data = await svc.create(req.body)
  res.status(201).json(new ApiResponse(201, data, 'Product created'))
})

const update = asyncHandler(async (req, res) => {
  const data = await svc.update(req.params.id, req.body)
  res.json(new ApiResponse(200, data, 'Product updated'))
})

const remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id)
  res.json(new ApiResponse(200, null, 'Product deleted'))
})

module.exports = { getAll, getBySlug, create, update, remove }