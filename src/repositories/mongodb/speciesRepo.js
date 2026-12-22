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

const pickAllowed = (data) =>
  Object.fromEntries(Object.entries(data).filter(([k]) => ALLOWED_FIELDS.includes(k)));

const getAll = async () => {
  return Species.find().sort({ common_name: 1 });
};

const getBySpecies = async (speciesName) => {
  return Species.findOne({ species: speciesName });
};

const getById = async (id) => {
  return Species.findOne({ species_id: id });
};

const create = async (data) => {
  return Species.create(pickAllowed(data));
};

const update = async (id, data) => {
  return Species.findOneAndUpdate(
    { species_id: id },
    { $set: pickAllowed(data) },
    { new: true }
  );
};

const remove = async (id) => {
  await Species.deleteOne({ species_id: id });
};

module.exports = { getAll, getBySpecies, getById, create, update, remove };
