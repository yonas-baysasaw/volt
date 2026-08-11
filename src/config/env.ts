import dotenv from 'dotenv';
dotenv.config();

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: parseInt(process.env.PORT ?? '4000', 10),

  MONGODB_URI: required('MONGODB_URI', 'mongodb://localhost:27017/volt_db'),

  JWT_ACCESS_SECRET: required('JWT_ACCESS_SECRET', 'dev_access_secret_change_me'),
  JWT_REFRESH_SECRET: required('JWT_REFRESH_SECRET', 'dev_refresh_secret_change_me'),
  JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY ?? '15m',
  JWT_REFRESH_EXPIRY_DAYS: parseInt(process.env.JWT_REFRESH_EXPIRY_DAYS ?? '30', 10),

  CLIENT_CUSTOMER_URL: process.env.CLIENT_CUSTOMER_URL ?? 'http://localhost:5173',
  CLIENT_MECHANIC_URL: process.env.CLIENT_MECHANIC_URL ?? 'http://localhost:5174',
  CLIENT_ADMIN_URL: process.env.CLIENT_ADMIN_URL ?? 'http://localhost:5175',

  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME ?? '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY ?? '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET ?? '',

  SMS_API_URL: process.env.SMS_API_URL ?? '',
  SMS_API_KEY: process.env.SMS_API_KEY ?? '',

  FCM_PROJECT_ID: process.env.FCM_PROJECT_ID ?? '',

  CHAPA_SECRET_KEY: process.env.CHAPA_SECRET_KEY ?? '',
  SANTIMPAY_SECRET_KEY: process.env.SANTIMPAY_SECRET_KEY ?? '',
  TELEBIRR_APP_ID: process.env.TELEBIRR_APP_ID ?? '',

  OTP_EXPIRY_MINUTES: parseInt(process.env.OTP_EXPIRY_MINUTES ?? '10', 10),
  OTP_MAX_ATTEMPTS: parseInt(process.env.OTP_MAX_ATTEMPTS ?? '5', 10),
};
