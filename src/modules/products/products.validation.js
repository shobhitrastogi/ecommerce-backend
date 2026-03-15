const Joi = require('joi')

const createSchema = Joi.object({
  category_id: Joi.string().uuid().required(),
  name:        Joi.string().min(2).max(255).required(),
  description: Joi.string().optional(),
  price:       Joi.number().min(0).required(),
  stock:       Joi.number().integer().min(0).default(0),
  status:      Joi.string().valid('active', 'inactive', 'out_of_stock').default('active'),
})

const updateSchema = Joi.object({
  category_id: Joi.string().uuid(),
  name:        Joi.string().min(2).max(255),
  description: Joi.string(),
  price:       Joi.number().min(0),
  stock:       Joi.number().integer().min(0),
  status:      Joi.string().valid('active', 'inactive', 'out_of_stock'),
})

module.exports = { createSchema, updateSchema }