import './load-env';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const express = require('express');

let cachedServer: any;

async function getServer() {
  if (cachedServer) return cachedServer;

  const expressApp = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp));
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(new TransformResponseInterceptor('pickup-orders-service'));
  await app.init();

  cachedServer = expressApp;
  return cachedServer;
}

export default async function handler(req: any, res: any) {
  const server = await getServer();
  return server(req, res);
}
