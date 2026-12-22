import * as Joi from 'joi';

// Revisa el archivo .env al arrancar.
// Si falta una variable o tiene un valor inválido, la API no arranca
// y te dice exactamente cuál es el problema.
export const envValidationSchema = Joi.object({
  PORT: Joi.number().default(3000),
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),

  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().default(5432),
  DB_USER: Joi.string().required(),
  DB_PASS: Joi.string().required(),
  DB_NAME: Joi.string().required(),

  CORS_ORIGIN: Joi.string().default('http://localhost:4200'),

  // Dirección de la app Angular: se usa para armar la URL de cada QR
  CARTA_URL_BASE: Joi.string().uri().default('http://localhost:4200'),

  // Datos del local que se imprimen en el ticket
  LOCAL_NOMBRE: Joi.string().default('Resto Bar'),
  LOCAL_DIRECCION: Joi.string().allow('').optional(),
  LOCAL_CUIT: Joi.string().allow('').optional(),

  // Reservas: cuánto dura una reserva y cuánto antes se marca la mesa
  RESERVA_DURACION_MIN: Joi.number().min(30).default(120),
  RESERVA_AVISO_MIN: Joi.number().min(0).default(60),

  JWT_SECRET: Joi.string().min(32).required(),
  JWT_HORAS: Joi.number().min(1).max(24).default(12),

  SEED_DUENO_EMAIL: Joi.string().email().optional(),
  SEED_DUENO_PASSWORD: Joi.string().min(8).optional(),
});
