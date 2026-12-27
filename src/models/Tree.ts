import mongoose, { Schema, Document } from 'mongoose';
export interface ITree extends Document<string> {
  _id: string; tree_id: string; botanical_name: string | null; common_name: string | null;
  family: string | null; area: string | null; latitude: number | null; longitude: number | null;
  age: string | null; timestamp: string | null; notes: string | null; image_link: string | null; created_at: Date;
}
const treeSchema = new Schema<ITree>({
  _id: { type: String, required: true },
  tree_id: { type: String, required: true, unique: true, trim: true },
  botanical_name: { type: String, default: null }, common_name: { type: String, default: null },
  family: { type: String, default: null, index: true }, area: { type: String, default: null, index: true },
  latitude: { type: Number, default: null, min: -90, max: 90 },
  longitude: { type: Number, default: null, min: -180, max: 180 },
  age: { type: String, default: null, maxlength: 20 }, timestamp: { type: String, default: null },
  notes: { type: String, default: null }, image_link: { type: String, default: null },
}, { collection: 'trees', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
treeSchema.index({ latitude: 1, longitude: 1 });
export const Tree = mongoose.model<ITree>('Tree', treeSchema, 'trees');
export default Tree;
