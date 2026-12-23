import mongoose, { Schema, Document } from 'mongoose';

export interface ITree extends Document {
  tree_id: string;
  botanical_name: string | null;
  common_name: string;
  family: string | null;
  area: string | null;
  latitude: number | null;
  longitude: number | null;
  age: number | null;
  notes: string | null;
  image_link: string | null;
  created_at: Date;
}

const treeSchema = new Schema<ITree>(
  {
    tree_id: { type: String, required: true, unique: true },
    botanical_name: { type: String, default: null },
    common_name: { type: String, required: true },
    family: { type: String, default: null, index: true },
    area: { type: String, default: null, index: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    age: { type: Number, default: null },
    notes: { type: String, default: null },
    image_link: { type: String, default: null },
  },
  {
    collection: 'trees',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

treeSchema.index({ latitude: 1, longitude: 1 });

export const Tree = mongoose.model<ITree>('Tree', treeSchema, 'trees');
export default Tree;
