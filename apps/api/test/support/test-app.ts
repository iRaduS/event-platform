import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import request from 'supertest';
import type { Database } from '../../src/database/database.types.js';

type HttpServer = Parameters<typeof request>[0];

/** Requests as one visitor: every call carries that visitor's session cookie. */
export interface Visitor {
  get: (path: string) => request.Test;
  post: (path: string) => request.Test;
  delete: (path: string) => request.Test;
}

export interface TestApp {
  app: NestExpressApplication;
  db: Database;
  visitor: (sessionId?: string) => Visitor;
  close: () => Promise<void>;
}

function visitorOf(server: HttpServer, sessionId: string): Visitor {
  const cookie = `eps_sid=${sessionId}`;
  return {
    get: (path) => request(server).get(path).set('Cookie', cookie),
    post: (path) => request(server).post(path).set('Cookie', cookie),
    delete: (path) => request(server).delete(path).set('Cookie', cookie),
  };
}

/**
 * The real AppModule on a throwaway Postgres container per test file, so parallel files
 * never share a database or a port. Migrations and the seed run exactly as in production.
 */
export async function startTestApp(): Promise<TestApp> {
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  process.env.DATABASE_URL = container.getConnectionUri();
  process.env.DATA_DIR = resolve(import.meta.dirname, '../../../../data');
  // Nothing listens there: no critical path depends on ml.
  process.env.ML_URL = 'http://127.0.0.1:9';

  // Imported after the env is set: module options read it on import.
  const { AppModule } = await import('../../src/app.module.js');
  const { configureApp } = await import('../../src/app.setup.js');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app);
  // An ephemeral port of its own: parallel requests share one listening server.
  await app.listen(0, '127.0.0.1');

  const server = app.getHttpServer() as HttpServer;
  return {
    app,
    db: app.get<Database>(getDrizzleToken()),
    visitor: (sessionId = randomUUID()) => visitorOf(server, sessionId),
    close: async () => {
      await app.close();
      await container.stop();
    },
  };
}
