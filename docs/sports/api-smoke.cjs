// Run only against a disposable local development environment.
const assert = require('node:assert/strict');
const { io } = require('../../frontend/node_modules/socket.io-client');
const base = 'http://localhost:3000/api/';
const suffix = Date.now().toString();
function socketEvent(socket, event) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.off(event, handler); reject(new Error('Timed out waiting for '+event)); }, 5000);
    function handler(value) { clearTimeout(timer); resolve(value); }
    socket.once(event, handler);
  });
}
async function request(path, method = 'GET', token, body, expected = 200) {
  const options = {
    method, headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(8000),
  };
  let response = await fetch(base + path, options);
  // Invalid-reference checks cannot create records. A transient unavailable
  // upstream is logged and the validation check is attempted once more.
  if (response.status === 503 && expected === 400) {
    console.log(method, path, '503 (dependency unavailable; retrying validation)');
    response = await fetch(base + path, {...options,signal:AbortSignal.timeout(8000)});
  }
  assert.equal(response.status, expected, method + ' ' + path);
  console.log(method, path, response.status);
  const json = await response.json();
  return json.data;
}
async function account(role) {
  const result = await request('auth/register','POST',undefined,{
    name:'Sports synthetic '+role,email:'sports-'+role.replace(/[^a-z]/gi,'')+'-'+suffix+'@example.test',
    password:'Synthetic-only-123',studentId:'test-'+suffix+'-'+role,role,
  },201);
  return result.accessToken;
}
async function main() {
  for (const [route, db] of [['tournaments','sports_tournaments_db'],['teams','sports_teams_db'],['match-scores','sports_scores_db']]) {
    assert.equal((await request(route+'/health')).db,db);
  }
  const admin = await account('Admin'), organizer = await account('Vendor/Club Admin'), student = await account('Student');
  const tournament = {name:'Synthetic Cup '+suffix,sport:'Football',season:'Test',venue:'Test venue',description:'Disposable development data'};
  await request('tournaments','POST',undefined,tournament,401);
  await request('tournaments','POST',student,tournament,403);
  await request('tournaments','POST',admin,{...tournament,sport:'Invalid'},400);
  await request('tournaments/invalid','GET',undefined,undefined,400);
  const event = await request('events','POST',organizer,{
    title:'Synthetic Sports Event '+suffix,description:'Development test event only',clubId:'synthetic-club',
    clubName:'Synthetic Club',location:'Test venue',startTime:'2026-12-20T12:00:00Z',endTime:'2026-12-20T13:00:00Z',capacity:10,
  },201);
  const t = await request('tournaments','POST',organizer,{...tournament,linkedEventId:event._id},201);
  assert.equal(t.linkedEvent.title,event.title);
  await request('tournaments/'+t._id,'GET');
  await request('tournaments?sport=Football&status=registration');
  await request('tournaments/'+t._id,'PATCH',admin,{venue:'Updated test venue'});
  const team = {name:'Synthetic Home',tournamentId:t._id,faculty:'CS',roster:['Synthetic Player']};
  await request('teams','POST',student,{...team,tournamentId:'aaaaaaaaaaaaaaaaaaaaaaaa'},400);
  const home = await request('teams','POST',student,team,201);
  const away = await request('teams','POST',admin,{...team,name:'Synthetic Away'},201);
  await request('teams/'+home._id,'PATCH',student,{roster:['Synthetic Player 2']});
  await request('teams/'+away._id,'PATCH',student,{name:'Unauthorized'},404);
  await request('teams/'+home._id);
  await request('teams?tournamentId='+t._id);
  const match = {tournamentId:t._id,homeTeamId:home._id,awayTeamId:away._id,kickoff:'2026-12-20T12:00:00Z'};
  await request('match-scores','POST',student,match,403);
  await request('match-scores','POST',organizer,{...match,awayTeamId:home._id},400);
  const other=await request('tournaments','POST',organizer,{...tournament,name:'Synthetic Other Cup '+suffix},201);
  const otherTeam=await request('teams','POST',admin,{...team,tournamentId:other._id,name:'Synthetic Other Team'},201);
  await request('match-scores','POST',organizer,{...match,awayTeamId:otherTeam._id},400);
  await request('teams/'+otherTeam._id,'DELETE',admin);
  await request('tournaments/'+other._id,'DELETE',admin);
  const m = await request('match-scores','POST',organizer,match,201);
  await request('match-scores/'+m._id);
  const score={revision:0,homeScore:2,awayScore:1,period:'10',status:'live'};
  await request('match-scores/'+m._id,'PATCH',student,score,403);
  await request('match-scores/'+m._id,'PATCH',organizer,{...score,homeScore:-1},400);
  const socket = io('http://localhost:3503',{transports:['websocket']});
  try {
    await socketEvent(socket,'connect');
    await new Promise((resolve,reject)=>socket.timeout(3000).emit('score:subscribe','all',(error,result)=>error || !result.ok ? reject(error || new Error('Subscription failed')) : resolve()));
    const update = socketEvent(socket,'score:updated');
    const started = await request('match-scores/'+m._id,'PATCH',organizer,score);
    assert.equal((await update).revision,started.revision);
    console.log('Socket.IO viewer received persisted score revision',started.revision);
    await request('match-scores/'+m._id,'PATCH',organizer,score,409);
    socket.disconnect();
    const reconnect = socketEvent(socket,'connect');
    socket.connect();
    await reconnect;
    await new Promise((resolve,reject)=>socket.timeout(3000).emit('score:subscribe',m._id,(error,result)=>error || !result.ok ? reject(error || new Error('Subscription failed')) : resolve()));
    const snapshot = await request('match-scores/'+m._id);
    assert.equal(snapshot.revision,1);
    const finalEvent = socketEvent(socket,'score:updated');
    await request('match-scores/'+m._id,'PATCH',organizer,{...score,revision:1,status:'final'});
    assert.equal((await finalEvent).revision,2);
    console.log('Socket.IO reconnection, fresh REST snapshot and match-specific room verified');
    await request('match-scores/'+m._id,'PATCH',admin,{...score,revision:2},409);
    const standings=await request('teams/standings?tournamentId='+t._id);
    assert.equal(standings.find(team=>team._id===home._id).wins,1);
    assert.equal(standings.find(team=>team._id===away._id).losses,1);
    await request('match-scores/'+m._id,'DELETE',organizer,undefined,409);
    const spare=await request('match-scores','POST',organizer,match,201);
    await request('match-scores/'+spare._id,'DELETE',organizer);
    if (process.env.SPORTS_KEEP_DEMO !== '1') {
      await request('teams/'+home._id,'DELETE',student);
      await request('tournaments/'+t._id,'DELETE',admin);
    } else {
      const live = await request('match-scores','POST',organizer,match,201);
      await request('match-scores/'+live._id,'PATCH',organizer,score);
      console.log('Synthetic browser demo tournament:',t.name);
      console.log('Synthetic organizer sign-in email: sports-VendorClubAdmin-'+suffix+'@example.test');
    }
    console.log('API smoke checks passed');
  } finally { socket.disconnect(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
