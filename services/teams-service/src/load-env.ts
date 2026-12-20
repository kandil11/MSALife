import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });
const shared = dotenv.parse(require('fs').existsSync(path.resolve(__dirname, '../../../.env'))
  ? require('fs').readFileSync(path.resolve(__dirname, '../../../.env')) : '');
for (const key of ['MONGO_URI', 'JWT_SECRET', 'API_GATEWAY_URL', 'CORS_ORIGIN']) {
  if (!process.env[key] && shared[key]) process.env[key] = shared[key];
}
