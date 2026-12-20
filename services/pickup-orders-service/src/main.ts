import './load-env';
import { WebSocketServer } from 'ws';
import { JwtService } from '@nestjs/jwt';
import { PickupOrderService } from './pickup-orders/pickup-orders.service';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { TransformResponseInterceptor } from './common/interceptors/transform-response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalInterceptors(
    new TransformResponseInterceptor('pickup-orders-service'),
  );

  const port = Number(process.env.PORT) || 3103;
  const sockets = new WebSocketServer({
    server: app.getHttpServer(),
    path: '/orders/live',
    maxPayload: 8192,
  });
  const orders = app.get(PickupOrderService);
  sockets.on('connection', (socket) => {
    const timer = setTimeout(() => socket.close(), 5000);
    socket.once('close', () => clearTimeout(timer));
    socket.once('message', async (data) => {
      try {
        const { token, id } = JSON.parse(data.toString());
        if (typeof id !== 'string' || !/^[a-f0-9]{24}$/.test(id)) throw Error();
        const actor = app.get(JwtService).verify(token);
        clearTimeout(timer);
        let last = '';
        while (socket.readyState === 1 && Date.now() < actor.exp * 1000) {
          const order = await orders.one(id, actor);
          if (last !== order.status) socket.send(JSON.stringify(order));
          last = order.status;
          if (last === 'PickedUp') break;
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
        socket.close();
      } catch {
        socket.close(1008);
      }
    });
  });
  await app.listen(port);
  console.log(
    `MSA Life PickupOrder Service running on http://localhost:${port}`,
  );
}

bootstrap();
