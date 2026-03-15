const router       = require('express').Router()
const ctrl         = require('./categories.controller')
const authenticate = require('../../middlewares/authenticate')
const authorize    = require('../../middlewares/authorize')

router.get ('/',         ctrl.getAll)
router.get ('/:slug',    ctrl.getBySlug)
router.post('/',         authenticate, authorize('admin'), ctrl.create)
router.put ('/:id',      authenticate, authorize('admin'), ctrl.update)
router.delete('/:id',    authenticate, authorize('admin'), ctrl.remove)

module.exports = router