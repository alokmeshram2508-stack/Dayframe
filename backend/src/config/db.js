import mongoose from 'mongoose';

let memoryServerInstance = null;

/**
 * Connects Mongoose to the configured MongoDB URI, with optional in-memory fallback in dev/test.
 * @param {{ mongodbUri: string, allowMemoryFallback: boolean, nodeEnv: string }} config
 * @returns {Promise<{ mode: 'external' | 'memory', uri: string }>}
 */
export const connectDatabase = async ({ mongodbUri, allowMemoryFallback, nodeEnv }) => {
  if (mongoose.connection.readyState === 1) {
    return {
      mode: memoryServerInstance ? 'memory' : 'external',
      uri: mongoose.connection.host,
    };
  }

  const shouldUseMemoryDirectly = mongodbUri === 'memory' || (!mongodbUri && allowMemoryFallback);

  if (!shouldUseMemoryDirectly && mongodbUri) {
    try {
      await mongoose.connect(mongodbUri, {
        serverSelectionTimeoutMS: 4000,
      });
      return { mode: 'external', uri: mongodbUri };
    } catch (error) {
      if (!allowMemoryFallback || nodeEnv === 'production') {
        throw error;
      }
      console.warn(
        `[db] Could not reach MONGODB_URI (${error.message}). Falling back to mongodb-memory-server for ${nodeEnv} mode.`
      );
    }
  }

  if (!allowMemoryFallback && nodeEnv !== 'test') {
    throw new Error('Database connection failed and in-memory fallback is disabled.');
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServerInstance = await MongoMemoryServer.create();
  const memoryUri = memoryServerInstance.getUri('taskflow_ai');
  await mongoose.connect(memoryUri);
  return { mode: 'memory', uri: memoryUri };
};

/**
 * Gracefully disconnects Mongoose and stops any in-memory MongoDB server instance.
 * @returns {Promise<void>}
 */
export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
};
