const router       = require('express').Router()
const ctrl         = require('./cart.controller')
const authenticate = require('../../middlewares/authenticate')

// All cart routes require login
router.use(authenticate)

router.get   ('/',                    ctrl.getCart)
router.post  ('/',                    ctrl.addItem)
router.put   ('/:productId',          ctrl.updateItem)
router.delete('/:productId',          ctrl.removeItem)
router.delete('/',                    ctrl.clearCart)

module.exports = router