import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { CARPETA_UPLOADS } from './modules/carta/fotos-productos';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // Todas las rutas empiezan con /api  (ej: http://localhost:3000/api/mesas)
  app.setGlobalPrefix('api');
  // Publica la carpeta uploads: api/uploads/productos/flan.jpg se ve en
  // http://localhost:3000/api/uploads/productos/flan.jpg (sin login, como cualquier imagen).
  // Va debajo de /api para que el proxy de Angular y el servidor la encuentren sin configurar nada más.
  app.useStaticAssets(CARPETA_UPLOADS, {
    prefix: '/api/uploads/',
    maxAge: '7d',
  });

  // Permite que Angular (en otro puerto) llame a la API
  app.enableCors({
    origin: config.get<string>('CORS_ORIGIN'),
    credentials: true,
  });

  // Valida automáticamente los datos que llegan en cada request (DTOs)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // borra campos que no están en el DTO
      forbidNonWhitelisted: true, // y si mandan campos de más, responde error 400
      transform: true, // convierte tipos (ej: "5" -> 5)
    }),
  );

  // Documentación interactiva en http://localhost:3000/api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Resto Bar API')
    .setDescription('Sistema de administración del Resto Bar')
    .setVersion('1.0')
    .addBearerAuth() // para probar endpoints con login (lo usamos en la Fase 1)
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true }, // no perder el token al recargar
  });

  const port = config.get<number>('PORT') ?? 3000;
  await app.listen(port);
  console.log(`API lista en http://localhost:${port}/api`);
  console.log(`Swagger en  http://localhost:${port}/api/docs`);
}
bootstrap();
