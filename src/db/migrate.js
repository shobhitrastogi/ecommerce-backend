require('dotenv').config()
const fs   = require('fs')
const path = require('path')
const { pool } = require('../config/database')

const MIGRATIONS_DIR = path.join(__dirname, 'migrations')

const run = async () => {
  const client = await pool.connect()

  try {
    // Create migrations tracker table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id         SERIAL      PRIMARY KEY,
        filename   VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const files = fs.readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort()

    for (const file of files) {
      const { rows } = await client.query(
        'SELECT id FROM _migrations WHERE filename = $1',
        [file]
      )

      if (rows.length > 0) {
        console.log(`⏭  Skipped  → ${file} (already applied)`)
        continue
      }

      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')

      await client.query('BEGIN')
      await client.query(sql)
      await client.query(
        'INSERT INTO _migrations (filename) VALUES ($1)',
        [file]
      )
      await client.query('COMMIT')

      console.log(`✅ Migrated  → ${file}`)
    }

    console.log('\n🎉 All migrations complete!')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('❌ Migration failed:', err.message)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

run()