import mongoose, { Schema, Document } from 'mongoose';

export interface IArea extends Document {
  area: string;
  area_code: string | null;
  image_url: string | null;
  description: string | null;
  navigation_notes: string | null;
  created_at: Date;
}

const areaSchema = new Schema<IArea>(
  {
    area: { type: String, required: true, unique: true, trim: true },
    area_code: { type: String, default: null },
    image_url: { type: String, default: null },
    description: { type: String, default: null },
    navigation_notes: { type: String, default: null },
  },
  {
    collection: 'areas',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const Area = mongoose.model<IArea>('Area', areaSchema, 'areas');
export default Area;
