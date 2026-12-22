const { Species } = require('../../models');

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

const pickAllowed = (data = {}) =>
  Object.fromEntries(
    Object.entries(data).filter(([k, v]) => ALLOWED_FIELDS.includes(k) && v !== undefined)
  );

const getAll = async () => {
  return Species.find().sort({ common_name: 1 });
};

const getBySpecies = async (speciesName) => {
  if (typeof speciesName !== 'string' || !speciesName.trim()) return null;
  return Species.findOne({ species: speciesName.trim() });
};

const getById = async (id) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  return Species.findOne({ species_id: id.trim() });
};

const create = async (data) => {
  return Species.create(pickAllowed(data));
};

const update = async (id, data) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  const updates = pickAllowed(data);
  if (!Object.keys(updates).length) return Species.findOne({ species_id: id.trim() });

  return Species.findOneAndUpdate(
    { species_id: id.trim() },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

const remove = async (id) => {
  if (typeof id !== 'string' || !id.trim()) return;
  await Species.deleteOne({ species_id: id.trim() });
};

module.exports = { getAll, getBySpecies, getById, create, update, remove };
