import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../..');

let memoryServerInstance = null;
let persistentFallbackActive = false;
let pendingConnectionPromise = null;

const flushWiredTiger = () => {
  if (!persistentFallbackActive || mongoose.connection.readyState !== 1) return;
  mongoose.connection.db
    ?.admin()
    .command({ fsync: 1 })
    .catch(() => {});
};

// Ensure local dev writes flush to disk so accounts and tasks survive node --watch / restarts.
mongoose.plugin((schema) => {
  schema.post(['save', 'insertMany', 'findOneAndUpdate', 'findOneAndDelete', 'updateMany', 'deleteMany'], () => {
    flushWiredTiger();
  });
});

/**
 * Connects Mongoose to the configured MongoDB URI, with optional persistent local fallback in dev.
 * @param {{ mongodbUri: string, allowMemoryFallback: boolean, nodeEnv: string }} config
 * @returns {Promise<{ mode: 'external' | 'memory', uri: string }>}
 */
export const connectDatabase = async ({ mongodbUri, allowMemoryFallback, nodeEnv, devDbPath }) => {
  if (mongoose.connection.readyState === 1) {
    return {
      mode: memoryServerInstance ? 'memory' : 'external',
      uri: mongoose.connection.host,
    };
  }

  if (pendingConnectionPromise) {
    return pendingConnectionPromise;
  }

  pendingConnectionPromise = (async () => {
    try {
      const shouldUseMemoryDirectly =
        (mongodbUri === 'memory' && nodeEnv !== 'production') || (!mongodbUri && allowMemoryFallback);
      let externalError = null;

      if (!shouldUseMemoryDirectly && mongodbUri && mongodbUri !== 'memory') {
        const isLocalDevUri =
          nodeEnv === 'development' && allowMemoryFallback && /127\.0\.0\.1|localhost/i.test(mongodbUri);
        try {
          await mongoose.connect(mongodbUri, {
            serverSelectionTimeoutMS: isLocalDevUri ? 1000 : nodeEnv === 'production' ? 15000 : 4000,
          });
          return { mode: 'external', uri: mongodbUri };
        } catch (error) {
          externalError = error;
          if (!allowMemoryFallback || nodeEnv === 'production') {
            throw error;
          }
          console.warn(
            `[db] Could not reach MONGODB_URI (${error.message}). Falling back to local persistent MongoDB storage in backend/.mongodb-data for ${nodeEnv} mode.`
          );
        }
      }

      if (nodeEnv === 'production' || (!allowMemoryFallback && nodeEnv !== 'test')) {
        throw new Error(
          externalError
            ? `Database connection failed: ${externalError.message}`
            : 'Invalid or missing MONGODB_URI for production. Set a MongoDB Atlas connection string.'
        );
      }

      let MongoMemoryServer;
      try {
        ({ MongoMemoryServer } = await import('mongodb-memory-server'));
      } catch (importErr) {
        const reason = externalError?.message || importErr.message;
        throw new Error(
          `Database connection failed (${reason}). Configure a valid MongoDB Atlas MONGODB_URI and set NODE_ENV=production.`
        );
      }
      const shouldPersistDevData = nodeEnv !== 'test' && mongodbUri !== 'memory';

      if (shouldPersistDevData) {
        const resolvedDbPath = devDbPath || path.join(backendRoot, '.mongodb-data');
        fs.mkdirSync(resolvedDbPath, { recursive: true });
        persistentFallbackActive = true;

        const createPersistent = () =>
          MongoMemoryServer.create({
            instance: {
              dbPath: resolvedDbPath,
              storageEngine: 'wiredTiger',
            },
          });

        // Wait briefly if a previous node --watch instance's mongod is still releasing mongod.lock
        const retryDelays = [800, 1200, 1500];
        let lastError;
        for (let attempt = 0; attempt <= retryDelays.length; attempt += 1) {
          try {
            memoryServerInstance = await createPersistent();
            lastError = null;
            break;
          } catch (err) {
            lastError = err;
            if (attempt < retryDelays.length) {
              await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
            }
          }
        }

        if (!memoryServerInstance) {
          console.warn(
            `[db] Could not acquire persistent dev DB (${lastError?.message}). Falling back to temporary in-memory MongoDB.`
          );
          persistentFallbackActive = false;
          memoryServerInstance = await MongoMemoryServer.create();
        }
      } else {
        persistentFallbackActive = false;
        memoryServerInstance = await MongoMemoryServer.create();
      }

      const memoryUri = memoryServerInstance.getUri('dayframe');
      await mongoose.connect(memoryUri);
      return { mode: 'memory', uri: memoryUri };
    } finally {
      pendingConnectionPromise = null;
    }
  })();

  return pendingConnectionPromise;
};

/**
 * Gracefully flushes, disconnects Mongoose, and stops any local MongoDB server instance.
 * @returns {Promise<void>}
 */
export const disconnectDatabase = async () => {
  if (persistentFallbackActive && mongoose.connection.readyState === 1) {
    await mongoose.connection.db?.admin().command({ fsync: 1 }).catch(() => {});
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop({ doCleanup: !persistentFallbackActive });
    memoryServerInstance = null;
    persistentFallbackActive = false;
  }
};
