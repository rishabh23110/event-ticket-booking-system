require('dotenv').config();

if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
  console.error('Set DATABASE_URL and JWT_SECRET in backend/.env before starting the server.');
  process.exit(1);
}

const app = require('./app');
const pool = require('./config/db');
const port = Number(process.env.PORT) || 4000;

pool.query('SELECT 1')
  .then(() => {
    app.listen(port, () => console.log(`Event booking API listening on port ${port}`));
  })
  .catch((error) => {
    console.error('Could not connect to PostgreSQL:', error.message);
    process.exit(1);
  });
