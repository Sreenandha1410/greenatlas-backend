import mongoose, { Schema, Document } from 'mongoose';
export interface ITreeLocationHistory extends Document<number> {
  _id: number; id: number; tree_id: string; old_latitude: number | null; old_longitude: number | null;
  new_latitude: number; new_longitude: number; changed_by: string | null; reason: string | null;
  action: 'UPDATE' | 'UNDO'; undo_of_id: number | null; reversed_by_id: number | null; created_at: Date;
}
const treeLocationHistorySchema = new Schema<ITreeLocationHistory>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  tree_id: { type: String, required: true, index: true },
  old_latitude: { type: Number, default: null, min: -90, max: 90 },
  old_longitude: { type: Number, default: null, min: -180, max: 180 },
  new_latitude: { type: Number, required: true, min: -90, max: 90 },
  new_longitude: { type: Number, required: true, min: -180, max: 180 },
  changed_by: { type: String, default: null }, reason: { type: String, default: null },
  action: { type: String, enum: ['UPDATE', 'UNDO'], default: 'UPDATE' },
  undo_of_id: { type: Schema.Types.Int32 as any, default: null },
  reversed_by_id: { type: Schema.Types.Int32 as any, default: null },
}, { collection: 'tree_location_history', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
export const TreeLocationHistory = mongoose.model<ITreeLocationHistory>('TreeLocationHistory', treeLocationHistorySchema, 'tree_location_history');
export default TreeLocationHistory;
