import mongoose, { Schema, Document } from 'mongoose';

export type ComplaintStatus = 'Pending' | 'In Progress' | 'Resolved';

export interface IComplaint extends Document {
  student_name: string;
  department: string;
  tree_id: string;
  tree_name: string | null;
  tree_area: string | null;
  issue_type: string;
  description: string | null;
  image_url: string | null;
  status: ComplaintStatus;
  admin_notes: string | null;
  created_at: Date;
  updated_at: Date;
}

const complaintSchema = new Schema<IComplaint>(
  {
    student_name: { type: String, required: true },
    department: { type: String, required: true },
    tree_id: { type: String, required: true },
    tree_name: { type: String, default: null },
    tree_area: { type: String, default: null },
    issue_type: { type: String, required: true },
    description: { type: String, default: null },
    image_url: { type: String, default: null },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Resolved'],
      default: 'Pending',
      index: true,
    },
    admin_notes: { type: String, default: null },
  },
  {
    collection: 'complaints',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const Complaint = mongoose.model<IComplaint>('Complaint', complaintSchema, 'complaints');
export default Complaint;
