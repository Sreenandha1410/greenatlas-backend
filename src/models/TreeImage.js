const mongoose = require('mongoose');

const treeImageSchema = new mongoose.Schema(
  {
    tree_id: { type: String, required: true, index: true },
    image_url: { type: String, required: true },
    caption: { type: String, default: null },
    is_primary: { type: Boolean, default: false },
  },
  {
    collection: 'tree_images',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

module.exports = mongoose.model('TreeImage', treeImageSchema, 'tree_images');
