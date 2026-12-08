import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_ENV_KEYS = [
  'PORT',
  'MONGODB_URI',
  'JWT_SECRET',
  'CLIENT_URL',
  'ADMIN_EMAIL',
  'ADMIN_INITIAL_PASSWORD',
];

for (const key of REQUIRED_ENV_KEYS) {
  const value = process.env[key];
  if (typeof value !== 'string' || value.trim() === '') {
    console.error(`[ENV ERROR] Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

export const env = {
  PORT: process.env.PORT,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  CLIENT_URL: process.env.CLIENT_URL,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_INITIAL_PASSWORD: process.env.ADMIN_INITIAL_PASSWORD,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
};
