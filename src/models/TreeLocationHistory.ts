import mongoose, { Schema, Document } from 'mongoose';

export interface ITreeLocationHistory extends Document {
  tree_id: string;
  old_latitude: number | null;
  old_longitude: number | null;
  new_latitude: number;
  new_longitude: number;
  changed_by: string;
  reason: string | null;
  action: string;
  undo_of_id: unknown;
  reversed_by_id: unknown;
  created_at: Date;
}

const treeLocationHistorySchema = new Schema<ITreeLocationHistory>(
  {
    tree_id: { type: String, required: true, index: true },
    old_latitude: { type: Number, default: null },
    old_longitude: { type: Number, default: null },
    new_latitude: { type: Number, required: true },
    new_longitude: { type: Number, required: true },
    changed_by: { type: String, default: 'admin' },
    reason: { type: String, default: null },
    action: { type: String, default: 'UPDATE' },
    undo_of_id: { type: Schema.Types.Mixed, default: null },
    reversed_by_id: { type: Schema.Types.Mixed, default: null },
  },
  {
    collection: 'tree_location_history',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const TreeLocationHistory = mongoose.model<ITreeLocationHistory>(
  'TreeLocationHistory',
  treeLocationHistorySchema,
  'tree_location_history'
);
export default TreeLocationHistory;
