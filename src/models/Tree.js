const mongoose = require('mongoose');

const treeSchema = new mongoose.Schema(
  {
    tree_id: { type: String, required: true, unique: true },
    botanical_name: { type: String, default: null },
    common_name: { type: String, required: true },
    family: { type: String, default: null, index: true },
    area: { type: String, default: null, index: true },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    age: { type: Number, default: null },
    notes: { type: String, default: null },
    image_link: { type: String, default: null },
  },
  {
    collection: 'trees',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

treeSchema.index({ latitude: 1, longitude: 1 });

module.exports = mongoose.model('Tree', treeSchema, 'trees');
