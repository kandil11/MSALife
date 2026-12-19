import * as path from 'path';
import * as dotenv from 'dotenv';

// Load optional service-local .env first, then shared root .env for MONGO_URI / JWT_SECRET / URLs
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
