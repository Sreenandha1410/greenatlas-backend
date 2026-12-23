import mongoose, { Schema, Document } from 'mongoose';

export interface IPageView extends Document {
  path: string;
  device_type: string;
  browser: string;
  os: string;
  source: string;
  created_at: Date;
}

const pageViewSchema = new Schema<IPageView>(
  {
    path: { type: String, default: '/' },
    device_type: { type: String, default: 'desktop' },
    browser: { type: String, default: 'Unknown' },
    os: { type: String, default: 'Unknown' },
    source: { type: String, default: 'web' },
  },
  {
    collection: 'page_views',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const PageView = mongoose.model<IPageView>('PageView', pageViewSchema, 'page_views');
export default PageView;
