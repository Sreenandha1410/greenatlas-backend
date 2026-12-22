const mongoose = require('mongoose');

const areaSchema = new mongoose.Schema(
  {
    area: { type: String, required: true, unique: true, trim: true },
    area_code: { type: String, default: null },
    image_url: { type: String, default: null },
    description: { type: String, default: null },
    navigation_notes: { type: String, default: null },
  },
  {
    collection: 'areas',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

module.exports = mongoose.model('Area', areaSchema, 'areas');
