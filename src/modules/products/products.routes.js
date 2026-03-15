const router       = require('express').Router()
const ctrl         = require('./products.controller')
const authenticate = require('../../middlewares/authenticate')
const authorize    = require('../../middlewares/authorize')
const validate     = require('../../middlewares/validate')
const { createSchema, updateSchema } = require('./products.validation')

// Public
router.get('/',      ctrl.getAll)
router.get('/:slug', ctrl.getBySlug)

// Admin only
router.post  ('/',      authenticate, authorize('admin'), validate(createSchema), ctrl.create)
router.put   ('/:id',   authenticate, authorize('admin'), validate(updateSchema), ctrl.update)
router.delete('/:id',   authenticate, authorize('admin'), ctrl.remove)

module.exports = router