const Redis = require('ioredis')

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  retryStrategy: (times) => Math.min(times * 50, 2000),
  lazyConnect: true,
})

redis.on('connect', () => console.log('✅ Redis connected'))
redis.on('error',   (err) => console.error('Redis error:', err))

const connectRedis = async () => {
  await redis.connect()
}

module.exports = { redis, connectRedis }