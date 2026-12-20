// Starts the real services on local ports with an isolated MongoDB test instance
// or, when explicitly requested, the development Atlas URI in the ignored .env.
// Install mongodb-memory-server outside the repository, then set MONGO_TEST_MODULE
// to its absolute package directory.
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const net = require('node:net');
const { setTimeout: delay } = require('node:timers/promises');

const root = path.resolve(__dirname, '../..');
const services = [
  ['api-gateway',3000,'health'], ['auth-service',3001,'auth/health'],
  ['events-service',3202,'events/health'], ['tournaments-service',3501,'tournaments/health'],
  ['teams-service',3502,'teams/health'], ['match-scores-service',3503,'match-scores/health'],
];
const children = [];
let mongo;
let stop;
process.on('SIGINT',()=>{if(stop)stop();else for(const child of children)child.kill();});

async function portAvailable(port) {
  return new Promise(resolve => {
    const socket = net.connect({host:'127.0.0.1',port});
    socket.once('connect',()=>{socket.destroy();resolve(false);});
    socket.once('error',()=>resolve(true));
  });
}
async function ready(port, route) {
  for (let i=0; i<40; i++) {
    try {
      const response = await fetch('http://127.0.0.1:'+port+'/'+route,{signal:AbortSignal.timeout(1000)});
      if(response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Service did not become ready on port '+port);
}
async function main() {
  for(const [,port] of services) if(!await portAvailable(port)) throw new Error('Port already occupied: '+port);
  let uri;
  const atlas = process.env.SPORTS_TEST_ATLAS === '1';
  if (atlas) {
    const dotenv = require(path.join(root,'services/tournaments-service/node_modules/dotenv'));
    uri = dotenv.parse(require('node:fs').readFileSync(path.join(root,'.env'))).MONGO_URI;
    if (!uri || !/^mongodb(\+srv)?:\/\//.test(uri)) throw new Error('Configure a development MongoDB URI');
  } else {
    if(!process.env.MONGO_TEST_MODULE) throw new Error('MONGO_TEST_MODULE is required');
    const {MongoMemoryServer}=require(process.env.MONGO_TEST_MODULE);
    mongo=await MongoMemoryServer.create();
    uri=mongo.getUri();
  }
  const env = {
    ...process.env, MONGO_URI:uri, JWT_SECRET:randomBytes(32).toString('hex'),
    API_GATEWAY_URL:'http://127.0.0.1:3000',
    AUTH_SERVICE_URL:'http://127.0.0.1:3001',
    EVENTS_SERVICE_URL:'http://127.0.0.1:3202',
    TOURNAMENTS_SERVICE_URL:'http://127.0.0.1:3501',
    TEAMS_SERVICE_URL:'http://127.0.0.1:3502',
    MATCH_SCORES_SERVICE_URL:'http://127.0.0.1:3503',
    ANNOUNCEMENTS_SERVICE_URL:'http://127.0.0.1:3701',
  };
  delete env.DB_NAME;
  const testSuffix = Date.now();
  function startService(service,port) {
    const testDb = service === 'auth-service' ? 'sports_test_auth_'+testSuffix
      : service === 'events-service' ? 'sports_test_events_'+testSuffix : undefined;
    const child=spawn(process.execPath,['dist/main.js'],{
      cwd:path.join(root,'services',service),env:{...env,PORT:String(port),...(atlas && testDb ? {DB_NAME:testDb} : {})},stdio:'ignore',windowsHide:true,
    });
    children.push(child);
    return child;
  }
  for(const [service,port] of services) startService(service,port);
  await Promise.all(services.map(([,port,route])=>ready(port,route)));
  const test=spawn(process.execPath,[path.join(__dirname,'api-smoke.cjs')],{cwd:root,stdio:'inherit',windowsHide:true});
  const code=await new Promise(resolve=>test.once('exit',resolve));
  if(code!==0) throw new Error('API smoke test exited '+code);
  const { MongoClient } = require(path.join(root, 'services/tournaments-service/node_modules/mongodb'));
  const client = await MongoClient.connect(uri);
  try {
    for (const [name,collection] of [['sports_tournaments_db','tournaments'],['sports_teams_db','teams'],['sports_scores_db','matchscores']]) {
      if (!await client.db(name).collection(collection).findOne({}, {projection:{_id:1}})) throw new Error('Missing records in '+name);
      console.log('Verified separate database:',name, 'collection:',collection);
    }
  } finally { await client.close(); }
  // Stop the actual local Events service and verify graceful dependency failure.
  const eventsProcess=children[2];
  const exited=new Promise(resolve=>eventsProcess.once('exit',resolve));
  eventsProcess.kill();
  await exited;
  const authResponse=await fetch(env.API_GATEWAY_URL+'/api/auth/register',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({name:'Synthetic dependency tester',email:'sports-dependency-'+testSuffix+'@example.test',password:'Synthetic-only-123',studentId:'test-dependency-'+testSuffix,role:'Admin'}),
    signal:AbortSignal.timeout(8000),
  });
  if(authResponse.status!==201) throw new Error('Could not create synthetic dependency test account');
  const token=(await authResponse.json()).data.accessToken;
  const dependencyResponse=await fetch(env.API_GATEWAY_URL+'/api/tournaments',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify({name:'Synthetic dependency test',sport:'Football',season:'Test',venue:'Test venue',description:'Should fail safely',linkedEventId:'aaaaaaaaaaaaaaaaaaaaaaaa'}),
    signal:AbortSignal.timeout(8000),
  });
  if(dependencyResponse.status!==503) throw new Error('Expected 503 from unavailable Events service, received '+dependencyResponse.status);
  console.log('Real Events service unavailable: tournament link rejected with 503');
  if(process.env.SPORTS_KEEP_SERVICES==='1') {
    startService('events-service',3202);
    await ready(3202,'events/health');
    console.log('Services available for browser demonstration. Press Ctrl+C to stop.');
    await new Promise(resolve=>{stop=resolve;});
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(async()=>{
  for(const child of children) child.kill();
  if(mongo) await mongo.stop();
});
