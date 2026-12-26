import mongoose, { Schema, Document } from 'mongoose';
export interface ITreeImage extends Document<number> {
  _id: number; id: number; tree_id: string | null; image_url: string; caption: string | null;
  is_primary: boolean; media_type: string | null; created_at: Date;
}
const treeImageSchema = new Schema<ITreeImage>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  tree_id: { type: String, default: null, index: true }, image_url: { type: String, required: true },
  caption: { type: String, default: null }, is_primary: { type: Boolean, default: false },
  media_type: { type: String, default: null },
}, { collection: 'tree_images', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
export const TreeImage = mongoose.model<ITreeImage>('TreeImage', treeImageSchema, 'tree_images');
export default TreeImage;
