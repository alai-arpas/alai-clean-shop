import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import postgres from 'postgres';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { sql } from 'drizzle-orm';
import * as schema from './schema';

export const DRIZZLE = Symbol('DRIZZLE');

export type DrizzleDB = PostgresJsDatabase<typeof schema>;

interface MockQueryChain extends PromiseLike<unknown[]> {
  from: () => MockQueryChain;
  where: () => MockQueryChain;
  values: () => MockQueryChain;
  set: () => MockQueryChain;
  onConflictDoUpdate: () => Promise<unknown[]>;
  returning: () => Promise<unknown[]>;
  catch: Promise<unknown[]>['catch'];
  finally: Promise<unknown[]>['finally'];
}

function createMockDrizzleDb(): DrizzleDB {
  const createChain = (): MockQueryChain => {
    const promise: Promise<unknown[]> = Promise.resolve([]);
    const chain: MockQueryChain = {
      from: () => chain,
      where: () => chain,
      values: () => chain,
      set: () => chain,
      onConflictDoUpdate: () => promise,
      returning: () => promise,
      then: promise.then.bind(promise) as PromiseLike<unknown[]>['then'],
      catch: promise.catch.bind(promise) as Promise<unknown[]>['catch'],
      finally: promise.finally.bind(promise) as Promise<unknown[]>['finally'],
    };
    return chain;
  };

  const noOpQueryTable = {
    findMany: () => Promise.resolve([]),
    findFirst: () => Promise.resolve(null),
  };

  const mockDb = {
    select: () => createChain(),
    insert: () => createChain(),
    update: () => createChain(),
    delete: () => createChain(),
    execute: () => Promise.resolve([]),
    transaction: <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => cb(mockDb),
    query: new Proxy(
      {},
      {
        get: () => noOpQueryTable,
      },
    ),
  };

  return mockDb as unknown as DrizzleDB;
}

export const DrizzleProvider = {
  provide: DRIZZLE,
  inject: [ConfigService],
  useFactory: async (configService: ConfigService): Promise<DrizzleDB> => {
    const logger = new Logger('DrizzleProvider');
    const connectionString = configService.get<string>('POSTGRES_DATABASE_URL');

    if (!connectionString) {
      logger.warn(
        'POSTGRES_DATABASE_URL not set — running with in-memory mock Drizzle DB',
      );
      return createMockDrizzleDb();
    }

    try {
      const client = postgres(connectionString, {
        connect_timeout: 2,
      });
      const db = drizzle(client, {
        schema,
      });
      await db.execute(sql`SELECT 1`);
      return db;
    } catch (error) {
      logger.warn(
        `PostgreSQL not reachable (${error instanceof Error ? error.message : String(error)}) — running with mock Drizzle DB`,
      );
      return createMockDrizzleDb();
    }
  },
};
