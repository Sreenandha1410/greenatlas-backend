import mongoose from 'mongoose';
import { Tree, TreeLocationHistory } from '../../models';
import { nextInt32Id } from './idRepo';

export const getRecent = async (limit = 20) => {
  const safeLimit = Math.min(Math.max(parseInt(String(limit), 10) || 20, 1), 100);
  const [history, trees] = await Promise.all([
    TreeLocationHistory.find().sort({ created_at: -1, _id: -1 }).limit(safeLimit).lean(),
    Tree.find({}, 'tree_id common_name botanical_name area').lean(),
  ]);
  const treeMap = new Map(trees.map((t: any) => [t.tree_id, t]));
  return history.map((h: any) => {
    const t: any = treeMap.get(h.tree_id) || {};
    return {
      ...h,
      id: Number(h._id),
      common_name: t.common_name ?? null,
      botanical_name: t.botanical_name ?? null,
      area: t.area ?? null,
    };
  });
};

export const getExportRows = async () => {
  const [history, trees] = await Promise.all([
    TreeLocationHistory.find().sort({ created_at: -1, _id: -1 }).lean(),
    Tree.find({}, 'tree_id common_name area').lean(),
  ]);
  const treeMap = new Map(trees.map((t: any) => [t.tree_id, t]));
  return history.map((h: any) => {
    const t: any = treeMap.get(h.tree_id) || {};
    return {
      id: Number(h._id),
      tree_id: h.tree_id,
      common_name: t.common_name ?? null,
      area: t.area ?? null,
      action: h.action,
      old_latitude: h.old_latitude,
      old_longitude: h.old_longitude,
      new_latitude: h.new_latitude,
      new_longitude: h.new_longitude,
      changed_by: h.changed_by,
      reason: h.reason,
      undo_of_id: h.undo_of_id,
      reversed_by_id: h.reversed_by_id,
      created_at: h.created_at,
    };
  });
};

export const getByTreeId = async (treeId: string, limit = 50, offset = 0) => {
  if (typeof treeId !== 'string' || !treeId.trim()) return [];
  const safeLimit = Math.min(Math.max(parseInt(String(limit), 10) || 50, 1), 100);
  const safeOffset = Math.max(parseInt(String(offset), 10) || 0, 0);
  return TreeLocationHistory.find({ tree_id: treeId.trim() })
    .sort({ created_at: -1, _id: -1 })
    .skip(safeOffset)
    .limit(safeLimit);
};

export const updateTreeLocationAtomic = async (
  treeId: string,
  latitude: number,
  longitude: number,
  changedBy: string,
  reason: string | null
) => {
  const session = await mongoose.startSession();
  try {
    let payload: { status: number; body: Record<string, any> } = {
      status: 500,
      body: { error: 'Transaction failed' },
    };
    await session.withTransaction(async () => {
      const old = await Tree.findOne({ tree_id: treeId }).session(session);
      if (!old) {
        payload = { status: 404, body: { error: 'Tree not found.' } };
        return;
      }

      const oldLat = old.latitude == null ? null : Number(old.latitude);
      const oldLng = old.longitude == null ? null : Number(old.longitude);

      if (
        oldLat !== null &&
        oldLng !== null &&
        Math.abs(oldLat - latitude) < 1e-10 &&
        Math.abs(oldLng - longitude) < 1e-10
      ) {
        payload = {
          status: 200,
          body: {
            success: true,
            unchanged: true,
            tree: { tree_id: old.tree_id, latitude: oldLat, longitude: oldLng },
          },
        };
        return;
      }

      const updated = await Tree.findOneAndUpdate(
        { tree_id: treeId },
        { $set: { latitude, longitude } },
        { returnDocument: 'after', runValidators: true, session }
      );

      const nextId = await nextInt32Id('tree_location_history');
      const [logged] = await TreeLocationHistory.create(
        [
          {
            _id: nextId,
            id: nextId,
            tree_id: treeId,
            old_latitude: oldLat,
            old_longitude: oldLng,
            new_latitude: latitude,
            new_longitude: longitude,
            changed_by: changedBy,
            reason,
            action: 'UPDATE',
          },
        ],
        { session }
      );

      payload = {
        status: 200,
        body: {
          success: true,
          tree: {
            tree_id: updated!.tree_id,
            latitude: updated!.latitude,
            longitude: updated!.longitude,
          },
          history: logged.toJSON(),
        },
      };
    });
    return payload;
  } finally {
    await session.endSession();
  }
};

export const undoTreeLocationAtomic = async (treeId: string, changedBy: string) => {
  const session = await mongoose.startSession();
  try {
    let payload: { status: number; body: Record<string, any> } = {
      status: 500,
      body: { error: 'Transaction failed' },
    };
    await session.withTransaction(async () => {
      const current = await Tree.findOne({ tree_id: treeId }).session(session);
      if (!current) {
        payload = { status: 404, body: { error: 'Tree not found.' } };
        return;
      }

      const event = await TreeLocationHistory.findOne({
        tree_id: treeId,
        action: 'UPDATE',
        reversed_by_id: null,
      })
        .sort({ created_at: -1, _id: -1 })
        .session(session);

      if (!event) {
        payload = {
          status: 409,
          body: { error: 'No saved location correction is available to undo.' },
        };
        return;
      }

      if (event.old_latitude == null || event.old_longitude == null) {
        payload = {
          status: 409,
          body: { error: 'The previous coordinates were missing; cannot undo automatically.' },
        };
        return;
      }

      const lat = Number(event.old_latitude);
      const lng = Number(event.old_longitude);

      const updated = await Tree.findOneAndUpdate(
        { tree_id: treeId },
        { $set: { latitude: lat, longitude: lng } },
        { returnDocument: 'after', runValidators: true, session }
      );

      const nextId = await nextInt32Id('tree_location_history');
      const [undo] = await TreeLocationHistory.create(
        [
          {
            _id: nextId,
            id: nextId,
            tree_id: treeId,
            old_latitude: current.latitude == null ? null : Number(current.latitude),
            old_longitude: current.longitude == null ? null : Number(current.longitude),
            new_latitude: lat,
            new_longitude: lng,
            changed_by: changedBy,
            reason: `Undo of correction #${event._id}`,
            action: 'UNDO',
            undo_of_id: Number(event._id),
          },
        ],
        { session }
      );

      await TreeLocationHistory.updateOne(
        { _id: event._id },
        { $set: { reversed_by_id: Number(undo._id) } },
        { session }
      );

      payload = {
        status: 200,
        body: {
          success: true,
          tree: {
            tree_id: updated!.tree_id,
            latitude: updated!.latitude,
            longitude: updated!.longitude,
          },
          undone: event.toJSON(),
          history: undo.toJSON(),
        },
      };
    });
    return payload;
  } finally {
    await session.endSession();
  }
};
