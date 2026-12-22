const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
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

module.exports = mongoose.model('Complaint', complaintSchema, 'complaints');
