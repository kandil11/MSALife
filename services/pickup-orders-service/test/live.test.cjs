const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { NestFactory } = require('@nestjs/core');
const { JwtService } = require('@nestjs/jwt');
const WebSocket = require('ws');
test(
  'authenticated socket delivers the four pickup stages',
  { timeout: 20000 },
  async (t) => {
    const server = createServer();
    const jwt = new JwtService({ secret: 'local-test' });
    const stages = ['Pending', 'Preparing', 'Ready', 'PickedUp'];
    let next = 0;
    const orders = {
      one: async (id, actor) => {
        assert.equal(actor.sub, 'demo');
        return { _id: id, status: stages[next++] };
      },
    };
    t.mock.method(NestFactory, 'create', async () => ({
      enableCors() {},
      useGlobalPipes() {},
      useGlobalInterceptors() {},
      getHttpServer: () => server,
      get: (service) => (service === JwtService ? jwt : orders),
      listen: () => server.listen(0, '127.0.0.1'),
    }));
    const started = once(server, 'listening');
    require('../dist/main');
    await started;
    const socket = new WebSocket(
      'ws://127.0.0.1:' + server.address().port + '/orders/live',
    );
    t.after(() => {
      socket.terminate();
      server.close();
    });
    const seen = [];
    socket.on('message', (data) => seen.push(JSON.parse(data).status));
    await once(socket, 'open');
    socket.send(
      JSON.stringify({
        id: '1'.repeat(24),
        token: jwt.sign({ sub: 'demo' }, { expiresIn: 60 }),
      }),
    );
    await once(socket, 'close');
    assert.deepEqual(seen, stages);
  },
);
