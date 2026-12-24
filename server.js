require('dotenv').config();

const express = require('express');
const cors = require('cors');
const multer = require('multer');

const db = require('./db');
const { uploadDir } = require('./utils/files');

const authRoutes = require('./routes/auth');
const uploadRoutes = require('./routes/upload');
const statsRoutes = require('./routes/stats');
const servicesRoutes = require('./routes/services');
const projectsRoutes = require('./routes/projects');
const bookingsRoutes = require('./routes/bookings');
const enquiriesRoutes = require('./routes/enquiries');
const settingsRoutes = require('./routes/settings');

const app = express();

app.disable('x-powered-by');

// Running behind a proxy such as Nginx? Set TRUST_PROXY=1 so rate limits see the real address.
if (process.env.TRUST_PROXY) {
  app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
}

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN
      ? process.env.CLIENT_ORIGIN.split(',').map((origin) => origin.trim())
      : true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Uploaded service and project photos
app.use(
  '/uploads',
  express.static(uploadDir, {
    maxAge: '7d',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  })
);

// ---------------------------------------------------------------
// Test routes
// ---------------------------------------------------------------

app.get('/', (req, res) => {
  res.json({ message: 'Mr Handy Backend is running!' });
});

app.get('/api/db-test', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT DATABASE() AS dbName');
    res.json({ message: 'MySQL connected successfully!', database: rows[0].dbName });
  } catch (error) {
    console.error('MySQL error:', error.message);
    res.status(500).json({ message: 'MySQL connection failed' });
  }
});

// ---------------------------------------------------------------
// Admin
// ---------------------------------------------------------------

app.use('/api/admin', authRoutes); // POST /login, GET /me
app.use('/api/admin/upload', uploadRoutes); // POST   (photo upload)
app.use('/api/admin/stats', statsRoutes); // GET    (dashboard numbers)

// ---------------------------------------------------------------
// Public website + admin editing
// ---------------------------------------------------------------

app.use('/api/services', servicesRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/enquiries', enquiriesRoutes);
app.use('/api/settings', settingsRoutes);

// ---------------------------------------------------------------
// Errors
// ---------------------------------------------------------------

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'The image is too large (maximum 5 MB)'
        : 'The image could not be uploaded';

    return res.status(400).json({ message });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid request data' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request is too large' });
  }

  // Our own errors (HttpError) carry a message that is safe to show.
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  console.error(err);

  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

if (!process.env.JWT_SECRET || !process.env.ADMIN_PASSWORD_HASH || !process.env.ADMIN_USERNAME) {
  console.warn(
    'Warning: ADMIN_USERNAME, ADMIN_PASSWORD_HASH or JWT_SECRET is missing in .env, so admin login will not work.'
  );
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
