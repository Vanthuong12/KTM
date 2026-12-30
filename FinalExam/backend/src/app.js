const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const env = require('./config/env');
const connectDatabase = require('./config/db');
const { ensureSeeded } = require('./seed');
const formatters = require('./utils/formatters');
const { uploadDir } = require('./middleware/upload');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const leadRoutes = require('./routes/leadRoutes');
const quoteRoutes = require('./routes/quoteRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const webRoutes = require('./routes/webRoutes');

const app = express();
app.set('trust proxy', 1); // Required behind Render / reverse proxies for rate-limit & secure cookies

// View engine (Pug)
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));
app.locals = {
  ...app.locals,
  ...formatters,
  appName: 'ApexCRM',
};

// Security headers (configured to allow Google Fonts, Chart.js CDN, inline init, and PWA service worker)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        workerSrc: ["'self'"],
        manifestSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(
  cors({
    origin: env.CORS_ORIGIN.includes('*') ? true : env.CORS_ORIGIN,
    credentials: true,
  })
);

app.use(compression());
app.use(morgan(env.IS_PROD ? 'combined' : 'dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// Expose Service Worker & Manifest at root scope with proper headers
app.get('/sw.js', (_req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'public', 'sw.js'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(__dirname, 'public', 'manifest.webmanifest'));
});

// Static assets & uploaded business cards
app.use(express.static(path.join(__dirname, 'public'), { maxAge: env.IS_PROD ? '7d' : 0 }));
app.use('/uploads', express.static(uploadDir));

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    data: {
      status: 'ok',
      service: 'ApexCRM REST API',
      timestamp: new Date().toISOString(),
    },
  });
});

// REST API routes
app.use('/api', authRoutes);
app.use('/api/leads', leadRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Web Pug routes
app.use('/', webRoutes);

// 404 & Error handler
app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await connectDatabase();
  try {
    await ensureSeeded();
  } catch (err) {
    console.error('[SEED] Auto-seed error:', err.message);
  }
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[SERVER] ApexCRM running at http://localhost:${env.PORT}`);
    console.log(`[API]    Health check:  http://localhost:${env.PORT}/api/health`);
  });
}

if (require.main === module) {
  start();
}

module.exports = app;
