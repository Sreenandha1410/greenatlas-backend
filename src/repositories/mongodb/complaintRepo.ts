import { Complaint } from '../../models';
import { nextInt32Id, parseInt32Id } from './idRepo';
export const create = async (data: Record<string, any>) => {
  const nextId = await nextInt32Id('complaints');
  const doc = await Complaint.create({
    _id: nextId, id: nextId, student_name: data.student_name,
    department: data.department, tree_id: data.tree_id ?? null, tree_name: data.tree_name || null,
    tree_area: data.tree_area || null, issue_type: data.issue_type, description: data.description || null,
    image_url: data.image_url || null, status: 'Pending',
  });
  return doc.toJSON();
};
export const getAll = async () => Complaint.find().sort({ created_at: -1, _id: -1 });
export const updateStatus = async (id: string, { status, admin_notes }: { status: string; admin_notes?: string | null }) => {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  const doc = await Complaint.findByIdAndUpdate(numericId,
    { $set: { status, admin_notes: admin_notes || null } },
    { returnDocument: 'after', runValidators: true });
  return doc ? doc.toJSON() : null;
};
