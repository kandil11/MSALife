const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { Module, ValidationPipe } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { JwtService } = require('@nestjs/jwt');
const { io } = require('node:module').createRequire(require.resolve('../../../frontend/package.json'))('socket.io-client');
const { MessagesGateway } = require('../dist/messages/messages.gateway');
const { MessagesService } = require('../dist/messages/messages.service');
const { CreateAnnouncementDto } = require('../../announcements-service/dist/announcements/dto/create-announcement.dto');
const { CreateChannelDto } = require('../../chat-channels-service/dist/channels/dto/create-channel.dto');

const id = '675000000000000000000201';
const actor = { sub: 'student', role: 'Student', name: 'Reader' };

test('Events payload accepted, forged author and negative counts rejected', async () => {
  const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });
  const event = { title: '[New Event] Demo', body: 'Come to campus', sourceService: 'events-service', referenceEventId: id, priority: 'normal' };
  const meta = { type: 'body', metatype: CreateAnnouncementDto };
  assert.equal((await pipe.transform(event, meta)).referenceEventId, id);
  await assert.rejects(pipe.transform({ ...event, createdByUserId: id }, meta));
  await assert.rejects(pipe.transform({ name: 'Art', topic: 'Drawing', memberCount: -1 }, { ...meta, metatype: CreateChannelDto }));
});

test('another student cannot change a message', async () => {
  const service = new MessagesService({ findById: () => ({ exec: async () => ({ senderId: 'other' }) }) });
  service.checkChannel = async () => {};
  await assert.rejects(service.remove(id, actor), error => error.status === 403);
});

test('live rooms with mock identity, channel lookup and persistence', { timeout: 10000 }, async t => {
  const saved = [];
  const service = new MessagesService({ create: async item => { saved.push(item); return item; } });
  service.checkChannel = async () => {};
  class App {}
  Module({ providers: [MessagesGateway, { provide: MessagesService, useValue: service },
    { provide: JwtService, useValue: { verify: () => actor } }] })(App);
  const app = await NestFactory.create(App, { logger: false, abortOnError: false });
  await app.listen(0, '127.0.0.1');
  const clients = [0,1,2].map(() => io('http://127.0.0.1:' + app.getHttpServer().address().port, { transports: ['websocket'] }));
  t.after(async () => { clients.forEach(c => c.disconnect()); await app.close(); });
  await Promise.all(clients.map(c => once(c, 'connect')));
  const [sender, reader, outsider] = clients;
  const payload = { channelId: id, content: 'Hello' };
  const send = data => sender.timeout(2000).emitWithAck('sendMessage', data);
  assert.equal((await send(payload)).ok, false);
  for (const c of clients) {
    const channelId = c === outsider ? '675000000000000000000202' : id;
    assert.equal((await c.timeout(2000).emitWithAck('joinChannel', { channelId })).ok, true);
  }
  assert.equal((await send({ ...payload, senderName: 'Fake' })).ok, false);
  const received = once(reader, 'newMessage');
  const leaked = [];
  outsider.on('newMessage', m => leaked.push(m));
  assert.equal((await send(payload)).ok, true);
  assert.equal((await received)[0].senderName, actor.name);
  await outsider.timeout(2000).emitWithAck('joinChannel', { channelId: id });
  assert.deepEqual(leaked, []);
  assert.equal(saved.length, 1);
});
