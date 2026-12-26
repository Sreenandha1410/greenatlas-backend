import mongoose, { Schema, Document } from 'mongoose';
export interface IPageView extends Document<number> {
  _id: number; id: number; path: string; device_type: string | null; browser: string | null;
  os: string | null; source: string | null; visited_at: Date | string | null;
}
const pageViewSchema = new Schema<IPageView>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  path: { type: String, required: true },
  device_type: { type: String, default: null }, browser: { type: String, default: null },
  os: { type: String, default: null }, source: { type: String, default: null },
  visited_at: { type: Schema.Types.Mixed, default: null },
}, { collection: 'page_views', versionKey: false });
export const PageView = mongoose.model<IPageView>('PageView', pageViewSchema, 'page_views');
export default PageView;
