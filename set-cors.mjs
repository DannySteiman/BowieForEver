import { Storage } from '@google-cloud/storage';
import { readFileSync } from 'fs';

const serviceAccount = JSON.parse(readFileSync('./service-account.json', 'utf8'));

const storage = new Storage({
  projectId: serviceAccount.project_id,
  credentials: serviceAccount,
});

const bucketName = 'bowie-forever.firebasestorage.app';

const corsConfig = [
  {
    origin: [
      'http://localhost:8081',
      'http://localhost:8082',
      'http://localhost:8083',
      'http://localhost:19006',
    ],
    method: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD', 'OPTIONS'],
    responseHeader: ['Content-Type', 'Authorization', 'x-goog-resumable'],
    maxAgeSeconds: 3600,
  },
];

const bucket = storage.bucket(bucketName);
await bucket.setCorsConfiguration(corsConfig);
console.log(`CORS set on ${bucketName}`);
