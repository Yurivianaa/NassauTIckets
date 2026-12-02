// Cria as tabelas e o usuário gestor inicial.  Uso: npm run setup
import fs from 'node:fs';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: +(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'nassau_tickets',
  multipleStatements: true,
});
await conn.query(fs.readFileSync(new URL('../sql/schema.sql', import.meta.url), 'utf8'));
const user = process.env.ADMIN_USER || 'admin';
const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
await conn.query(
  "INSERT IGNORE INTO users (name, username, password_hash, role) VALUES (?, ?, ?, 'GESTOR')",
  [process.env.ADMIN_NAME || 'Gestor', user, hash]
);
console.log(`Banco pronto. Gestor: ${user}`);
await conn.end();
