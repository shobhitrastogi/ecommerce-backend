const router       = require('express').Router()
const controller   = require('./auth.controller')
const validate     = require('../../middlewares/validate')
const authenticate = require('../../middlewares/authenticate')
const { registerSchema, loginSchema } = require('./auth.validation')

router.post('/register', validate(registerSchema), controller.register)
router.post('/login',    validate(loginSchema),    controller.login)
router.post('/refresh',                            controller.refresh)
router.post('/logout',   authenticate,             controller.logout)
router.get ('/me',       authenticate,             controller.getMe)

module.exports = router