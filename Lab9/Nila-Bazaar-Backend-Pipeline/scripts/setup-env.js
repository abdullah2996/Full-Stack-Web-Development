const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const target = path.join(__dirname, '..', '.env');
const source = path.join(__dirname, '..', '.env.example');
if (fs.existsSync(target)) {
  console.log('.env already exists. Left it unchanged.');
  process.exit(0);
}
let value = fs.readFileSync(source, 'utf8');
value = value.replace('REPLACE_WITH_RANDOM_ACCESS_SECRET', randomBytes(32).toString('hex'));
value = value.replace('REPLACE_WITH_RANDOM_REFRESH_SECRET', randomBytes(32).toString('hex'));
fs.writeFileSync(target, value, { mode: 0o600, flag: 'wx' });
console.log('Created .env with two independent random JWT secrets.');
