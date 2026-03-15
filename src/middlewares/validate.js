const ApiError = require('../utils/ApiError')

const validate = (schema) => (req, res, next) => {
  const { error } = schema.validate(req.body, { abortEarly: false })
  if (!error) return next()

  const errors = error.details.map((d) => d.message)
  throw new ApiError(422, 'Validation failed', errors)
}

module.exports = validate