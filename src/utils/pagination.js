const paginate = (query, { page = 1, limit = 10 }, existingParamsCount = 0) => {
  const pageNum  = Math.max(1, parseInt(page))
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)))
  const offset   = (pageNum - 1) * limitNum

  const limitIdx  = existingParamsCount + 1
  const offsetIdx = existingParamsCount + 2

  return {
    query:  `${query} LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    values: [limitNum, offset],
    meta: (total) => ({
      total,
      page:       pageNum,
      limit:      limitNum,
      totalPages: Math.ceil(total / limitNum),
      hasNext:    pageNum < Math.ceil(total / limitNum),
      hasPrev:    pageNum > 1,
    }),
  }
}

module.exports = paginate