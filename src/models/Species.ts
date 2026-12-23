import mongoose, { Schema, Document } from 'mongoose';

export interface ISpecies extends Document {
  species_id: string;
  common_name: string;
  tamil_name: string | null;
  kingdom: string;
  division: string | null;
  class: string | null;
  order_name: string | null;
  family: string | null;
  genus: string | null;
  species: string | null;
  origin: string | null;
  name_breakdown: string | null;
  general_description: string | null;
  avg_height: string | null;
  lifespan: string | null;
  growth_rate: string | null;
  flowering_season: string | null;
  fruiting_season: string | null;
  native_exotic: string;
  pollination_method: string | null;
  wildlife_supported: string | null;
  ecological_importance: string | null;
  medicinal_uses: string | null;
  economic_uses: string | null;
  environmental_benefits: string | null;
  cultural_significance: string | null;
  interesting_facts: string | null;
  conservation_status: string;
  image_url: string | null;
  flora_type: 'tree' | 'plant';
  o2_produced_daily: string | null;
  co2_absorbed_daily: string | null;
  created_at: Date;
}

const speciesSchema = new Schema<ISpecies>(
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

export const Species = mongoose.model<ISpecies>('Species', speciesSchema, 'species');
export default Species;
