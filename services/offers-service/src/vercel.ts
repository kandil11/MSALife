import './load-env';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { Request, Response } from 'express';

async function createServer() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  configureApp(app);
  await app.init();
  return app.getHttpAdapter().getInstance();
}

let server: ReturnType<typeof createServer> | undefined;

export default async function handler(req: Request, res: Response) {
  server ??= createServer().catch((error) => {
    server = undefined;
    throw error;
  });
  (await server)(req, res);
}
