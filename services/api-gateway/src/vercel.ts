import './load-env';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { createProxyMiddleware } from 'http-proxy-middleware';
import type { Request, Response } from 'express';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const express = require('express');

const ROUTE_MAP: Array<{ prefix: string; targetEnv: string; defaultTarget: string }> = [
  { prefix: '/api/auth', targetEnv: 'AUTH_SERVICE_URL', defaultTarget: 'http://localhost:3001' },

  // Student 1: Food Court
  { prefix: '/api/outlets', targetEnv: 'OUTLETS_SERVICE_URL', defaultTarget: 'http://localhost:3101' },
  { prefix: '/api/menus', targetEnv: 'MENUS_SERVICE_URL', defaultTarget: 'http://localhost:3102' },
  { prefix: '/api/orders', targetEnv: 'PICKUP_ORDERS_SERVICE_URL', defaultTarget: 'http://localhost:3103' },

  // Student 2: Clubs & Events
  { prefix: '/api/clubs', targetEnv: 'CLUBS_SERVICE_URL', defaultTarget: 'http://localhost:3201' },
  { prefix: '/api/events', targetEnv: 'EVENTS_SERVICE_URL', defaultTarget: 'http://localhost:3202' },
  { prefix: '/api/rsvps', targetEnv: 'RSVPS_SERVICE_URL', defaultTarget: 'http://localhost:3203' },

  // Student 3: Marketplace
  { prefix: '/api/listings', targetEnv: 'LISTINGS_SERVICE_URL', defaultTarget: 'http://localhost:3301' },
  { prefix: '/api/offers', targetEnv: 'OFFERS_SERVICE_URL', defaultTarget: 'http://localhost:3302' },
  { prefix: '/api/reviews', targetEnv: 'SELLER_REVIEWS_SERVICE_URL', defaultTarget: 'http://localhost:3303' },

  // Student 4: Lost & Found
  { prefix: '/api/lost-reports', targetEnv: 'LOST_REPORTS_SERVICE_URL', defaultTarget: 'http://localhost:3401' },
  { prefix: '/api/found-items', targetEnv: 'FOUND_ITEMS_SERVICE_URL', defaultTarget: 'http://localhost:3402' },
  { prefix: '/api/item-claims', targetEnv: 'ITEM_CLAIMS_SERVICE_URL', defaultTarget: 'http://localhost:3403' },

  // Student 5: Campus Sports & Rec
  { prefix: '/api/tournaments', targetEnv: 'TOURNAMENTS_SERVICE_URL', defaultTarget: 'http://localhost:3501' },
  { prefix: '/api/teams', targetEnv: 'TEAMS_SERVICE_URL', defaultTarget: 'http://localhost:3502' },
  { prefix: '/api/match-scores', targetEnv: 'MATCH_SCORES_SERVICE_URL', defaultTarget: 'http://localhost:3503' },

  // Student 6: Campus Polls & Feedback
  { prefix: '/api/polls', targetEnv: 'POLLS_SERVICE_URL', defaultTarget: 'http://localhost:3601' },
  { prefix: '/api/votes', targetEnv: 'VOTES_SERVICE_URL', defaultTarget: 'http://localhost:3602' },
  { prefix: '/api/suggestions', targetEnv: 'SUGGESTIONS_SERVICE_URL', defaultTarget: 'http://localhost:3603' },

  // Student 7: Campus Community
  { prefix: '/api/channels', targetEnv: 'CHAT_CHANNELS_SERVICE_URL', defaultTarget: 'http://localhost:3701' },
  { prefix: '/api/messages', targetEnv: 'MESSAGES_SERVICE_URL', defaultTarget: 'http://localhost:3702' },
  { prefix: '/api/announcements', targetEnv: 'ANNOUNCEMENTS_SERVICE_URL', defaultTarget: 'http://localhost:3703' },
];

let cachedServer: any;

async function getServer() {
  if (cachedServer) return cachedServer;

  const expressApp = express();
  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp), {
    bodyParser: false,
  });

  app.enableCors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()) : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Cache-Control', 'Last-Event-ID'],
  });

  for (const route of ROUTE_MAP) {
    const target = process.env[route.targetEnv] || route.defaultTarget;
    expressApp.use(
      route.prefix,
      createProxyMiddleware({
        target,
        changeOrigin: true,
        pathRewrite: (path) => `${route.prefix.replace('/api', '')}${path === '/' ? '' : path}`,
        on: {
          proxyRes: (proxyRes, _req: Request, res: Response) => {
            if (proxyRes.headers['content-type']?.includes('text/event-stream')) {
              res.setHeader('Cache-Control', 'no-cache');
              res.setHeader('Connection', 'keep-alive');
              res.setHeader('X-Accel-Buffering', 'no');
            }
          },
          error: (_err, _req, res: any) => {
            if (!res.headersSent) {
              res.status(502).json({
                success: false,
                service: 'api-gateway',
                message: `Upstream service unreachable for ${route.prefix}`,
              });
            }
          },
        },
      }),
    );
  }

  await app.init();
  cachedServer = expressApp;
  return cachedServer;
}

export default async function handler(req: any, res: any) {
  const server = await getServer();
  return server(req, res);
}
