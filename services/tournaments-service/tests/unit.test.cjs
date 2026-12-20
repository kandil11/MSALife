require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('class-validator');
const { CreateDto } = require('../dist/tournaments/dto');
const { TournamentService } = require('../dist/tournaments/tournaments.service');
const { ParseObjectIdPipe } = require('../dist/common/pipes/parse-object-id.pipe');

const sample = { name:'Demo cup', sport:'Football', season:'Winter', venue:'Demo venue', description:'Synthetic data' };
test('valid tournament creation preserves authenticated creator', async () => {
  assert.equal((await validate(Object.assign(new CreateDto(),sample))).length,0);
  const service = new TournamentService({create: async data=>data});
  const created = await service.create(sample,{sub:'demo-organizer'});
  assert.equal(created.createdByUserId,'demo-organizer');
  assert.equal(created.status,'registration');
});
test('invalid tournament fields fail validation', async () => {
  assert.ok((await validate(Object.assign(new CreateDto(),{...sample,sport:'Chess',name:''}))).length >= 2);
});
test('invalid ObjectId is rejected', () => {
  assert.throws(()=>new ParseObjectIdPipe().transform('invalid'), /Invalid MongoDB ObjectId/);
});
test('unavailable campus event prevents tournament creation', async t => {
  t.mock.method(global,'fetch',async()=>{throw new Error('offline');});
  const service = new TournamentService({ create:async()=>assert.fail('Unexpected write') });
  await assert.rejects(service.create({...sample,linkedEventId:'aaaaaaaaaaaaaaaaaaaaaaaa'},{sub:'organizer'}),/Required campus service unavailable/);
});
