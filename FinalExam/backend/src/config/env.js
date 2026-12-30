const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PROD: process.env.NODE_ENV === 'production',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sales_crm_db',
  JWT_SECRET: process.env.JWT_SECRET || 'fallback_dev_secret_change_me',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGIN: (process.env.CORS_ORIGIN || '*')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
  SEED_ADMIN_NAME: process.env.SEED_ADMIN_NAME || 'VanThuong',
  SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL || 'vanthuong@apexcrm.vn',
  SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD || 'vanthuong',
  SEED_SALES_PASSWORD: process.env.SEED_SALES_PASSWORD || 'Sales@123456',
};

if (env.IS_PROD && (!process.env.JWT_SECRET || env.JWT_SECRET === 'fallback_dev_secret_change_me')) {
  throw new Error('JWT_SECRET must be explicitly configured in production.');
}

module.exports = env;
