const { verifyAccessToken } = require('../utils/jwt')
const { redis }              = require('../config/redis')
const ApiError               = require('../utils/ApiError')
const asyncHandler           = require('../utils/asyncHandler')

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token      = authHeader && authHeader.split(' ')[1]  // Bearer <token>

  if (!token) throw new ApiError(401, 'Access token missing')

  // Check if token is blacklisted (logged out)
  const isBlacklisted = await redis.get(`bl:${token}`)
  if (isBlacklisted) throw new ApiError(401, 'Token has been revoked')

  const decoded = verifyAccessToken(token)
  req.user = decoded
  next()
})

module.exports = authenticate