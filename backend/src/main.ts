import 'dotenv/config';
import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const cookieParser = require('cookie-parser');
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  // Validate secrets on startup
  const insecureDefaults = ['default-secret', 'default-refresh-secret'];
  const jwtSecret = process.env.JWT_SECRET;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

  if (!jwtSecret || insecureDefaults.includes(jwtSecret)) {
    console.error(
      'FATAL ERROR: JWT_SECRET environment variable is missing or set to an insecure default value ("' +
        jwtSecret +
        '"). Please provide a secure custom secret.'
    );
    process.exit(1);
  }

  if (!jwtRefreshSecret || insecureDefaults.includes(jwtRefreshSecret)) {
    console.error(
      'FATAL ERROR: JWT_REFRESH_SECRET environment variable is missing or set to an insecure default value ("' +
        jwtRefreshSecret +
        '"). Please provide a secure custom secret.'
    );
    process.exit(1);
  }

  const app = await NestFactory.create(AppModule);

  app.use(cookieParser());

  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.setGlobalPrefix('api');

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(new TransformInterceptor(new Reflector()));

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`🚀 MediQueue Backend running on http://localhost:${port}/api`);
}

bootstrap();
