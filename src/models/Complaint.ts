import mongoose, { Schema, Document } from 'mongoose';
export interface IComplaint extends Document<number> {
  _id: number; id: number; student_name: string; department: string; tree_id: string | null;
  tree_name: string | null; tree_area: string | null; issue_type: string; description: string | null;
  image_url: string | null; status: string; admin_notes: string | null; created_at: Date; updated_at: Date;
}
const complaintSchema = new Schema<IComplaint>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  student_name: { type: String, required: true, trim: true }, department: { type: String, required: true, trim: true },
  tree_id: { type: String, default: null }, tree_name: { type: String, default: null },
  tree_area: { type: String, default: null }, issue_type: { type: String, required: true, trim: true },
  description: { type: String, default: null }, image_url: { type: String, default: null },
  status: { type: String, default: 'Pending', index: true }, admin_notes: { type: String, default: null },
}, { collection: 'complaints', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, versionKey: false });
export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema, 'complaints');
export default Complaint;
