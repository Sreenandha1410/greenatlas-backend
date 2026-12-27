import mongoose, { Schema, Document } from 'mongoose';
export interface ISpecies extends Document<string> {
  _id: string; species_id: string; common_name: string | null; tamil_name: string | null;
  kingdom: string | null; division: string | null; class: string | null; order: string | null;
  family: string | null; genus: string | null; species: string | null; origin: string | null;
  name_breakdown: string | null; general_description: string | null; avg_height: string | null;
  lifespan: string | null; growth_rate: string | null; flowering_season: string | null;
  fruiting_season: string | null; native_exotic: string | null; pollination_method: string | null;
  wildlife_supported: string | null; ecological_importance: string | null; medicinal_uses: string | null;
  economic_uses: string | null; environmental_benefits: string | null; cultural_significance: string | null;
  interesting_facts: string | null; conservation_status: string | null; image_url: string | null;
  flora_type: 'tree' | 'plant'; o2_produced: string | null; co2_absorbed: string | null;
  o2_produced_daily: string | null; co2_absorbed_daily: string | null; created_at: Date;
}
const nullableString = { type: String, default: null };
const speciesSchema = new Schema<ISpecies>({
  _id: { type: String, required: true }, species_id: { type: String, required: true, unique: true, trim: true },
  common_name: { type: String, default: null, index: true }, tamil_name: nullableString,
  kingdom: nullableString, division: nullableString, class: nullableString, order: nullableString,
  family: { type: String, default: null, index: true }, genus: nullableString, species: nullableString,
  origin: nullableString, name_breakdown: nullableString, general_description: nullableString,
  avg_height: nullableString, lifespan: nullableString, growth_rate: nullableString,
  flowering_season: nullableString, fruiting_season: nullableString, native_exotic: nullableString,
  pollination_method: nullableString, wildlife_supported: nullableString, ecological_importance: nullableString,
  medicinal_uses: nullableString, economic_uses: nullableString, environmental_benefits: nullableString,
  cultural_significance: nullableString, interesting_facts: nullableString, conservation_status: nullableString,
  image_url: nullableString, flora_type: { type: String, enum: ['tree', 'plant'], default: 'tree' },
  o2_produced: nullableString, co2_absorbed: nullableString,
  o2_produced_daily: nullableString, co2_absorbed_daily: nullableString,
}, { collection: 'species', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
export const Species = mongoose.model<ISpecies>('Species', speciesSchema, 'species');
export default Species;
