require('dotenv').config();

const mysql = require('mysql2/promise');

// One shared connection pool for the whole API.
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mrhandy',
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  // Return DECIMAL columns (prices, hours) as numbers instead of strings.
  decimalNumbers: true,
});

module.exports = pool;
