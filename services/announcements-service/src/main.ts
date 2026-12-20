import './load-env';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

async function bootstrap() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: [
      'http://localhost:3010',
      'https://msa-life.vercel.app',
    ],
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(
    new TransformResponseInterceptor('announcements-service'),
  );

  const port = Number(process.env.PORT) || 3703;

  await app.listen(port);

  console.log(
    `MSA Life announcements Service running on http://localhost:${port}`,
  );
}

bootstrap();
