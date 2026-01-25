require('dotenv').config();

const config = {
  // Server
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  logLevel: process.env.LOG_LEVEL || 'info',

  // Database
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    database: process.env.DB_NAME || 'hala_db',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    saltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 10,
  },

  // External Services
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  map: {
    language: process.env.MAP_LANGUAGE || 'ar',
    region: process.env.MAP_REGION || 'eg',
  },

  // Socket.io
  socket: {
    pingTimeout: parseInt(process.env.SOCKET_PING_TIMEOUT, 10) || 5000,
    pingInterval: parseInt(process.env.SOCKET_PING_INTERVAL, 10) || 10000,
  },

  // URLs
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8081',
  trackingBaseUrl: process.env.TRACKING_BASE_URL || 'http://localhost:3000/track',

  // EvolutionAPI (WhatsApp)
  evolutionApiUrl: process.env.EVOLUTION_API_URL || 'http://4.251.193.65:8081',
  evolutionApiToken: process.env.EVOLUTION_API_TOKEN,
  evolutionInstanceName: process.env.EVOLUTION_INSTANCE_NAME || 'whatsappbot',
};

module.exports = config;
