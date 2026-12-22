const mongoose = require('mongoose');

const treeBoardSchema = new mongoose.Schema(
  {
    board_id: { type: String, required: true, unique: true },
    primary_tree_id: { type: String, required: true },
    board_type: {
      type: String,
      enum: ['individual', 'group'],
      default: 'individual',
      index: true,
    },
    status: {
      type: String,
      enum: ['Need to Fix', 'Board Fixed', 'Requires Maintenance'],
      default: 'Need to Fix',
      index: true,
    },
    group_tree_ids: { type: [String], default: [] },
    group_count: { type: Number, default: 1 },
    location_description: { type: String, default: null },
    area: { type: String, default: null, index: true },
    installed_date: { type: Date, default: null },
    last_checked: { type: Date, default: null },
    installed_by: { type: String, default: null },
    notes: { type: String, default: null },
  },
  {
    collection: 'tree_boards',
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

module.exports = mongoose.model('TreeBoard', treeBoardSchema, 'tree_boards');
