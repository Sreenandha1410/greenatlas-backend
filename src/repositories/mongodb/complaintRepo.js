const mongoose = require('mongoose');
const { Complaint } = require('../../models');

const create = async (data) => {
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

const getAll = async () => {
  return Complaint.find().sort({ created_at: -1 });
};

const updateStatus = async (id, { status, admin_notes } = {}) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await Complaint.findByIdAndUpdate(
    id,
    { $set: { status, admin_notes: admin_notes || null } },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
};

module.exports = { create, getAll, updateStatus };
