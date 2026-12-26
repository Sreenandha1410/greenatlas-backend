import mongoose from 'mongoose';

/**
 * Generates Int32 primary keys for collections migrated from SQL serial IDs.
 * The counter is initialized from the current maximum _id, then incremented
 * atomically. Run this only after connecting to the Atlas database.
 */
export async function nextInt32Id(collectionName: string): Promise<number> {
  const db = mongoose.connection.db;
  if (!db) throw new Error('MongoDB is not connected');

  const target = db.collection(collectionName);
  const maxRecord = await target.find({}, { projection: { _id: 1 } })
    .sort({ _id: -1 }).limit(1).next();
  const maxId = Number(maxRecord?._id ?? 0);
  if (!Number.isSafeInteger(maxId) || maxId < 0 || maxId >= 2147483647) {
    throw new Error(`Invalid or exhausted Int32 ID range for ${collectionName}`);
  }

  const counters = db.collection<{ _id: string; seq: number }>('_greenatlas_id_counters');
  await counters.updateOne(
    { _id: collectionName },
    { $max: { seq: maxId } },
    { upsert: true }
  );
  const result = await counters.findOneAndUpdate(
    { _id: collectionName },
    { $inc: { seq: 1 } },
    { returnDocument: 'after' }
  );
  const next = Number((result as any)?.seq ?? (result as any)?.value?.seq);
  if (!Number.isInteger(next) || next < 1 || next > 2147483647) {
    throw new Error(`Could not allocate a valid Int32 ID for ${collectionName}`);
  }
  return next;
}

export function parseInt32Id(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const parsed = typeof value === 'number' ? value : Number(value.trim());
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 2147483647) return null;
  return parsed;
}
