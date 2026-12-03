// npm run db:check  -> tests the PostgreSQL connection and shows what is inside the database
require('dotenv/config');
const { Client } = require('pg');

const TABLES = ['users', 'sessions', 'products', 'cart_items', 'orders', 'order_items', 'reviews'];

async function main() {
  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'nila_bazaar',
  };
  console.log(`Checking ${cfg.user}@${cfg.host}:${cfg.port}/${cfg.database} ...`);

  const client = new Client(cfg);
  try {
    await client.connect();
  } catch (err) {
    console.error('\n[FAIL] Cannot connect to PostgreSQL:', err.message);
    if (/password/i.test(err.message)) console.error('Hint: DB_PASSWORD in .env is wrong.');
    else if (/does not exist/i.test(err.message)) console.error('Hint: create the database "' + cfg.database + '" in pgAdmin first.');
    else if (/ECONNREFUSED/.test(err.message)) console.error('Hint: PostgreSQL is not running, or DB_HOST / DB_PORT is wrong.');
    process.exit(1);
  }

  const version = (await client.query('SELECT version()')).rows[0].version;
  console.log('[OK] Connected.', version.split(',')[0]);

  const found = (
    await client.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
  ).rows.map((r) => r.table_name);

  console.log('\nTable          Status    Rows');
  console.log('-------------  --------  ----');
  let missing = 0;
  for (const t of TABLES) {
    if (found.includes(t)) {
      const n = (await client.query(`SELECT COUNT(*)::int AS n FROM ${t}`)).rows[0].n;
      console.log(`${t.padEnd(13)}  OK        ${n}`);
    } else {
      missing++;
      console.log(`${t.padEnd(13)}  MISSING   -`);
    }
  }

  if (found.includes('migrations')) {
    const done = (await client.query('SELECT name FROM migrations ORDER BY id')).rows;
    console.log('\nMigrations run:', done.length ? done.map((m) => m.name).join(', ') : 'none');
  } else {
    console.log('\nMigrations run: none (no migrations table yet)');
  }

  const usersRows = found.includes('users') ? (await client.query('SELECT COUNT(*)::int AS n FROM users')).rows[0].n : 0;
  await client.end();
  if (missing) {
    console.log(`\n[WARN] ${missing} table(s) missing. Run:  npm run db:migrate`);
    process.exit(1);
  }
  const userCount = found.includes('users') ? usersRows : 0;
  if (userCount === 0) {
    console.log('\n[OK] Tables exist, but they are empty. Run:  npm run db:seed');
    return;
  }
  console.log('\n[OK] Database is ready.');
}
main();
