const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ValidationPipe } = require('@nestjs/common');
const {
  CreatePickupOrderDto,
} = require('../dist/pickup-orders/dto/create-pickup-order.dto');
const {
  PickupOrderService,
} = require('../dist/pickup-orders/pickup-orders.service');
const student = { role: 'Student', sub: 'alex' };
const vendor = { role: 'Vendor/Club Admin', sub: 'cafe' };
const outletId = '1'.repeat(24),
  itemId = '2'.repeat(24);
const bag = { outletId, items: [{ itemId, quantity: 3 }] };
test('checkout rejects fake prices, empty bags and invalid quantities', async () => {
  const pipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const validate = (value) =>
    pipe.transform(value, { type: 'body', metatype: CreatePickupOrderDto });
  await validate(bag);
  for (const items of [
    [],
    [{ itemId, quantity: 0 }],
    [{ itemId, quantity: 1, unitPrice: 0 }],
    [null],
  ])
    await assert.rejects(async () => validate({ outletId, items }), {
      status: 400,
    });
});
test('mock checkout uses gateway snapshots and rejects unavailable items', async (t) => {
  const menu = [
    { _id: itemId, outletId, name: 'Tea', priceEgp: 12.45, isAvailable: true },
  ];
  t.mock.method(global, 'fetch', async (url) =>
    Response.json({
      data: url.includes('/menus?')
        ? menu
        : { name: 'Cafe', ownerUserId: 'cafe', isOpen: true },
    }),
  );
  const service = new PickupOrderService({ create: (row) => row });
  const order = await service.create(bag, student);
  menu[0].priceEgp = 55;
  assert.equal(order.totalEgp, 37.35);
  assert.equal(order.items[0].unitPrice, 12.45);
  assert.equal(order.items[0].itemName, 'Tea');
  assert.equal(order.outletName, 'Cafe');
  assert.equal(order.studentId, 'alex');
  menu[0].isAvailable = false;
  await assert.rejects(service.create(bag, student), { status: 409 });
});
test('student and vendor scope, sequential transitions, polling and pending-only deletion', async () => {
  const row = {
    _id: 'id',
    studentId: 'alex',
    ownerUserId: 'cafe',
    status: 'Pending',
  };
  const match = (q) =>
    Object.keys(q).every((k) => q[k] === row[k]) ? { ...row } : null;
  const service = new PickupOrderService({
    findOne: match,
    findOneAndUpdate: (q, u) => match(q) && Object.assign(row, u.$set),
    findOneAndDelete: match,
  });
  await assert.rejects(service.one('id', { ...student, sub: 'other' }), {
    status: 404,
  });
  await assert.rejects(service.update('id', { status: 'Ready' }, vendor), {
    status: 409,
  });
  await assert.rejects(
    service.update('id', { status: 'Preparing' }, { ...vendor, sub: 'other' }),
    { status: 409 },
  );
  const pending = service.poll('id', 'Pending', student, { destroyed: false });
  await service.update('id', { status: 'Preparing' }, vendor);
  assert.equal((await pending).status, 'Preparing');
  await assert.rejects(service.remove('id', student), { status: 409 });
  for (const status of ['Ready', 'PickedUp'])
    assert.equal(
      (await service.update('id', { status }, vendor)).status,
      status,
    );
});
