import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongoClient, Db } from 'mongodb';

export const MONGO_DB = Symbol('MONGO_DB');

type MockDocument = Record<string, unknown>;
type RangeFilter = { $gte?: number; $lte?: number };

function createMockMongoDb(): Db {
  const collections = new Map<string, Map<string, MockDocument>>();

  const getStore = (name: string): Map<string, MockDocument> => {
    let store = collections.get(name);
    if (!store) {
      store = new Map();
      collections.set(name, store);
    }
    return store;
  };

  const matchesFilter = (doc: MockDocument, filter: MockDocument): boolean => {
    for (const [key, condition] of Object.entries(filter)) {
      if (
        condition !== null &&
        typeof condition === 'object' &&
        !Array.isArray(condition)
      ) {
        const range = condition as RangeFilter;
        const val = doc[key];
        if (typeof val !== 'number') return false;
        if (range.$gte !== undefined && val < range.$gte) return false;
        if (range.$lte !== undefined && val > range.$lte) return false;
      } else if (doc[key] !== condition) {
        return false;
      }
    }
    return true;
  };

  return {
    collection: (name: string) => {
      const store = getStore(name);
      return {
        findOne: (filter: MockDocument): Promise<MockDocument | null> => {
          for (const doc of store.values()) {
            if (matchesFilter(doc, filter)) return Promise.resolve(doc);
          }
          return Promise.resolve(null);
        },
        find: (filter: MockDocument = {}) => ({
          toArray: (): Promise<MockDocument[]> =>
            Promise.resolve(
              Array.from(store.values()).filter((doc) =>
                matchesFilter(doc, filter),
              ),
            ),
        }),
        updateOne: (
          filter: MockDocument,
          update: { $set?: MockDocument },
        ): Promise<{ acknowledged: boolean }> => {
          const rawId = filter._id ?? update.$set?._id ?? Date.now();
          const id =
            typeof rawId === 'string' || typeof rawId === 'number'
              ? String(rawId)
              : String(Date.now());
          const existing = store.get(id) ?? { _id: id };
          store.set(id, { ...existing, ...(update.$set ?? {}) });
          return Promise.resolve({ acknowledged: true });
        },
        deleteOne: (
          filter: MockDocument,
        ): Promise<{ acknowledged: boolean }> => {
          for (const [id, doc] of store.entries()) {
            if (matchesFilter(doc, filter)) {
              store.delete(id);
              break;
            }
          }
          return Promise.resolve({ acknowledged: true });
        },
      };
    },
  } as unknown as Db;
}

export const MongoProvider = {
  provide: MONGO_DB,
  inject: [ConfigService],
  useFactory: async (configService: ConfigService): Promise<Db> => {
    const logger = new Logger('MongoProvider');
    const uri = configService.get<string>('MONGODB_URI');
    const dbName = configService.get<string>('MONGODB_DB_NAME', 'clean_shop');

    if (!uri) {
      logger.warn('MONGODB_URI not set — running with in-memory mock MongoDB');
      return createMockMongoDb();
    }

    try {
      const client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 2000,
      });
      await client.connect();
      return client.db(dbName);
    } catch (error) {
      logger.warn(
        `MongoDB not reachable (${error instanceof Error ? error.message : String(error)}) — running with in-memory mock MongoDB`,
      );
      return createMockMongoDb();
    }
  },
};
