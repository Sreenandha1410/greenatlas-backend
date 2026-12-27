import mongoose, { Schema, Document } from 'mongoose';
export interface IArea extends Document<string> {
  _id: string; area: string; area_code: string; image_url: string | null;
  description: string | null; navigation_notes: string | null; created_at: Date;
}
const areaSchema = new Schema<IArea>({
  _id: { type: String, required: true },
  area: { type: String, required: true, unique: true, trim: true },
  area_code: { type: String, required: true, trim: true },
  image_url: { type: String, default: null },
  description: { type: String, default: null },
  navigation_notes: { type: String, default: null },
}, { collection: 'areas', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
export const Area = mongoose.model<IArea>('Area', areaSchema, 'areas');
export default Area;
