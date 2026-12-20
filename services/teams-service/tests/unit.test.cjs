require('reflect-metadata');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {TeamService} = require('../dist/teams/teams.service');
const sample = {name:'Demo team',tournamentId:'aaaaaaaaaaaaaaaaaaaaaaaa',faculty:'CS',roster:[]};
test('team requires a valid tournament and uses authenticated captain', async t=>{
  t.mock.method(global,'fetch',async()=>({ok:true,json:async()=>({success:true,data:{name:'Demo Cup',status:'registration'}})}));
  const service=new TeamService({create:async data=>data});
  const result=await service.create(sample,{sub:'demo-captain'});
  assert.equal(result.captainId,'demo-captain');
  assert.equal(result.tournamentName,'Demo Cup');
});
test('missing tournament rejects team creation', async t=>{
  t.mock.method(global,'fetch',async()=>({ok:false,status:404}));
  const service=new TeamService({create:async()=>assert.fail('Unexpected write')});
  await assert.rejects(service.create(sample,{sub:'demo-captain'}),/Referenced record not found/);
});
