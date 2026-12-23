import { Species } from '../../models';

const ALLOWED_FIELDS = [
  'species_id', 'common_name', 'tamil_name', 'kingdom', 'division', 'class',
  'order_name', 'family', 'genus', 'species', 'origin', 'name_breakdown',
  'general_description', 'avg_height', 'lifespan', 'growth_rate',
  'flowering_season', 'fruiting_season', 'native_exotic', 'pollination_method',
  'wildlife_supported', 'ecological_importance', 'medicinal_uses', 'economic_uses',
  'environmental_benefits', 'cultural_significance', 'interesting_facts',
  'conservation_status', 'image_url', 'flora_type',
  'o2_produced_daily', 'co2_absorbed_daily',
];

const pickAllowed = (data: Record<string, any> = {}) =>
  Object.fromEntries(
    Object.entries(data).filter(([k, v]) => ALLOWED_FIELDS.includes(k) && v !== undefined)
  );

export const getAll = async () => {
  return Species.find().sort({ common_name: 1 });
};

export const getBySpecies = async (speciesName: string) => {
  if (typeof speciesName !== 'string' || !speciesName.trim()) return null;
  return Species.findOne({ species: speciesName.trim() });
};

export const getById = async (id: string) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  return Species.findOne({ species_id: id.trim() });
};

export const create = async (data: Record<string, any>) => {
  return Species.create(pickAllowed(data));
};

export const update = async (id: string, data: Record<string, any>) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  const updates = pickAllowed(data);
  if (!Object.keys(updates).length) return Species.findOne({ species_id: id.trim() });

  return Species.findOneAndUpdate(
    { species_id: id.trim() },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

export const remove = async (id: string) => {
  if (typeof id !== 'string' || !id.trim()) return;
  await Species.deleteOne({ species_id: id.trim() });
};
