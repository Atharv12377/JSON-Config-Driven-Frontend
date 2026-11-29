import mongoose from 'mongoose';

const cache = globalThis.flowEngineMongo ??= {};

export class DatabaseUnavailable extends Error {
  status = 503;
}

export async function connectDb() {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB?.trim();
  if (!uri || !dbName) {
    throw new DatabaseUnavailable('Set MONGODB_URI and MONGODB_DB in .env.local.');
  }
  cache.promise ??= mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 3000, bufferCommands: false }).catch(() => {
    delete cache.promise;
    throw new DatabaseUnavailable('Unable to reach MongoDB. Check the connection settings.');
  });
  return (await cache.promise).connection;
}

export async function checkDb() {
  const connection = await connectDb();
  try {
    await connection.db.command({ ping: 1 });
  } catch {
    throw new DatabaseUnavailable('Unable to reach MongoDB. Check the connection settings.');
  }
}
