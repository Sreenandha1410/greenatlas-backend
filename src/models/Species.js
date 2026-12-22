const mongoose = require('mongoose');

const speciesSchema = new mongoose.Schema(
  {
    species_id: { type: String, required: true, unique: true },
    common_name: { type: String, required: true, index: true },
    tamil_name: { type: String, default: null },
    kingdom: { type: String, default: 'Plantae' },
    division: { type: String, default: null },
    class: { type: String, default: null },
    order_name: { type: String, default: null },
    family: { type: String, default: null, index: true },
    genus: { type: String, default: null },
    species: { type: String, default: null },
    origin: { type: String, default: null },
    name_breakdown: { type: String, default: null },
    general_description: { type: String, default: null },
    avg_height: { type: String, default: null },
    lifespan: { type: String, default: null },
    growth_rate: { type: String, default: null },
    flowering_season: { type: String, default: null },
    fruiting_season: { type: String, default: null },
    native_exotic: { type: String, default: 'Native' },
    pollination_method: { type: String, default: null },
    wildlife_supported: { type: String, default: null },
    ecological_importance: { type: String, default: null },
    medicinal_uses: { type: String, default: null },
    economic_uses: { type: String, default: null },
    environmental_benefits: { type: String, default: null },
    cultural_significance: { type: String, default: null },
    interesting_facts: { type: String, default: null },
    conservation_status: { type: String, default: 'Least Concern' },
    image_url: { type: String, default: null },
    flora_type: { type: String, enum: ['tree', 'plant'], default: 'tree' },
    o2_produced_daily: { type: String, default: null },
    co2_absorbed_daily: { type: String, default: null },
  },
  {
    collection: 'species',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

module.exports = mongoose.model('Species', speciesSchema, 'species');
