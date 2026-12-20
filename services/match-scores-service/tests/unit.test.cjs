require('reflect-metadata');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validate} = require('class-validator');
const {MatchScoreService}=require('../dist/match-scores/match-scores.service');
const {ScoreGateway}=require('../dist/match-scores/score.gateway');
const {UpdateDto}=require('../dist/match-scores/dto');
const tournamentId='aaaaaaaaaaaaaaaaaaaaaaaa', homeTeamId='bbbbbbbbbbbbbbbbbbbbbbbb', awayTeamId='cccccccccccccccccccccccc';
const create={tournamentId,homeTeamId,awayTeamId,kickoff:'2026-12-20T12:00:00Z'};
const update={homeScore:1,awayScore:0,status:'live',revision:0,period:'10'};
const user={sub:'demo-organizer'};
function service(current) {
  const query = value=>({lean:()=>({exec:async()=>value})});
  return new MatchScoreService({findOne:()=>query(current),findOneAndUpdate:()=>query({...current,...update,revision:1})},{publish(){}});
}
test('same-team match rejects before remote call',async()=>{
  await assert.rejects(service({}).create({...create,awayTeamId:homeTeamId},user),/different teams/);
});
test('cross-tournament match rejects',async t=>{
  t.mock.method(global,'fetch',async url=>({ok:true,json:async()=>({success:true,data:url.includes('tournaments/')?{name:'Cup',sport:'Football',status:'active'}:{name:'Team',tournamentId:'different'}})}));
  await assert.rejects(service({}).create(create,user),/Both teams/);
});
test('valid score update increments revision',async()=>{
  assert.equal((await validate(Object.assign(new UpdateDto(),update))).length,0);
  const result=await service({revision:0,status:'scheduled'}).update('id',update,user);
  assert.equal(result.revision,1);
});
test('negative or fractional scores rejected by DTO',async()=>{
  assert.equal((await validate(Object.assign(new UpdateDto(),{...update,homeScore:-1,awayScore:1.5}))).length,2);
});
test('invalid status transition and final protection',async()=>{
  await assert.rejects(service({revision:0,status:'scheduled'}).update('id',{...update,status:'final'},user),/Invalid match status/);
  await assert.rejects(service({revision:0,status:'final'}).update('id',update,user),/Invalid match status/);
});
test('stale revision rejected',async()=>{
  await assert.rejects(service({revision:1,status:'live'}).update('id',update,user),/Score changed/);
});
test('score rooms reject invalid and nonexistent match IDs',async()=>{
  const gateway=new ScoreGateway({exists:async()=>null});
  const client={rooms:new Set(),join:async()=>assert.fail('Unexpected room join')};
  assert.equal((await gateway.subscribe(client,'invalid')).ok,false);
  assert.equal((await gateway.subscribe(client,homeTeamId)).ok,false);
});
