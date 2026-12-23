import mongoose, { Schema, Document } from 'mongoose';

export interface ITreeImage extends Document {
  tree_id: string;
  image_url: string;
  caption: string | null;
  is_primary: boolean;
  created_at: Date;
}

const treeImageSchema = new Schema<ITreeImage>(
  {
    tree_id: { type: String, required: true, index: true },
    image_url: { type: String, required: true },
    caption: { type: String, default: null },
    is_primary: { type: Boolean, default: false },
  },
  {
    collection: 'tree_images',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const TreeImage = mongoose.model<ITreeImage>('TreeImage', treeImageSchema, 'tree_images');
export default TreeImage;
