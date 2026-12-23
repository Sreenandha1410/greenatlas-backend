import mongoose from 'mongoose';
import { Complaint } from '../../models';

export const create = async (data: Record<string, any>) => {
  const doc = await Complaint.create({
    student_name: data.student_name,
    department: data.department,
    tree_id: data.tree_id,
    tree_name: data.tree_name || null,
    tree_area: data.tree_area || null,
    issue_type: data.issue_type,
    description: data.description || null,
    image_url: data.image_url || null,
    status: 'Pending',
  });
  return doc.toJSON();
};

export const getAll = async () => {
  return Complaint.find().sort({ created_at: -1 });
};

export const updateStatus = async (
  id: string,
  { status, admin_notes }: { status: string; admin_notes?: string | null }
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Complaint.findByIdAndUpdate(
    id,
    { $set: { status, admin_notes: admin_notes || null } },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
};
