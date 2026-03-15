const authService    = require('./auth.service')
const ApiResponse    = require('../../utils/ApiResponse')
const asyncHandler   = require('../../utils/asyncHandler')

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge:   7 * 24 * 60 * 60 * 1000,  // 7 days
}

const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(req.body)
  res
    .cookie('refreshToken', refreshToken, COOKIE_OPTS)
    .status(201)
    .json(new ApiResponse(201, { user, accessToken }, 'Registered successfully'))
})

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body)
  res
    .cookie('refreshToken', refreshToken, COOKIE_OPTS)
    .status(200)
    .json(new ApiResponse(200, { user, accessToken }, 'Login successful'))
})

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken
  const { accessToken, refreshToken } = await authService.refresh(token)
  res
    .cookie('refreshToken', refreshToken, COOKIE_OPTS)
    .status(200)
    .json(new ApiResponse(200, { accessToken }, 'Token refreshed'))
})

const logout = asyncHandler(async (req, res) => {
  const authHeader  = req.headers['authorization']
  const accessToken = authHeader && authHeader.split(' ')[1]
  await authService.logout(req.user.id, accessToken)
  res
    .clearCookie('refreshToken')
    .status(200)
    .json(new ApiResponse(200, null, 'Logged out successfully'))
})

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getMe(req.user.id)
  res.status(200).json(new ApiResponse(200, user, 'User fetched'))
})

module.exports = { register, login, refresh, logout, getMe }