const { getPool } = require('../../config/db');

// Columns allowed in species data
const allowedColumns = [
  'common_name',
  'tamil_name',
  'kingdom',
  'division',
  'class',
  'family',
  'genus',
  'species',
  'origin',
  'name_breakdown',
  'general_description',
  'avg_height',
  'lifespan',
  'growth_rate',
  'flowering_season',
  'fruiting_season',
  'native_exotic',
  'pollination_method',
  'wildlife_supported',
  'ecological_importance',
  'medicinal_uses',
  'economic_uses',
  'environmental_benefits',
  'cultural_significance',
  'interesting_facts',
  'conservation_status',
  'image_url',
  'flora_type'
];

// Database column names to return
const returningColumns = `
  species_id,
  common_name,
  tamil_name,
  kingdom,
  division,
  class,
  "order",
  family,
  genus,
  species,
  origin,
  name_breakdown,
  general_description,
  avg_height,
  lifespan,
  growth_rate,
  flowering_season,
  fruiting_season,
  native_exotic,
  pollination_method,
  wildlife_supported,
  ecological_importance,
  medicinal_uses,
  economic_uses,
  environmental_benefits,
  cultural_significance,
  interesting_facts,
  conservation_status,
  image_url,
  flora_type
`;

// Get all species
const getAll = async () => {
  const { rows } = await getPool().query(`
    SELECT
      species_id,
      common_name,
      genus,
      species,
      family,
      flora_type,
      native_exotic,
      image_url
    FROM species
    ORDER BY common_name
  `);

  return rows;
};

// Get species by scientific name
const getBySpecies = async (speciesName) => {
  const { rows } = await getPool().query(
    `SELECT ${returningColumns}
     FROM species
     WHERE species = $1`,
    [speciesName]
  );

  return rows[0] || null;
};

// Get species by ID
const getById = async (id) => {
  const { rows } = await getPool().query(
    `SELECT ${returningColumns}
     FROM species
     WHERE species_id = $1`,
    [id]
  );

  return rows[0] || null;
};

// Filter and prepare incoming data
const prepareData = (data) => {
  const filtered = {};

  for (const [key, value] of Object.entries(data || {})) {
    // Frontend may send order_name, but database column is "order"
    if (key === 'order_name' || key === 'order') {
      filtered['order'] = value;
    } else if (allowedColumns.includes(key)) {
      filtered[key] = value;
    }
  }

  return filtered;
};

// Create species
const create = async (data) => {
  const filtered = prepareData(data);

  const keys = Object.keys(filtered);

  if (keys.length === 0) {
    throw new Error('No valid species data provided');
  }

  const values = Object.values(filtered);

  const columns = keys
    .map(key => `"${key}"`)
    .join(', ');

  const placeholders = values
    .map((_, index) => `$${index + 1}`)
    .join(', ');

  const { rows } = await getPool().query(
    `INSERT INTO species (${columns})
     VALUES (${placeholders})
     RETURNING ${returningColumns}`,
    values
  );

  return rows[0];
};

// Update species
const update = async (id, data) => {
  const filtered = prepareData(data);

  const keys = Object.keys(filtered);

  if (keys.length === 0) {
    throw new Error('No valid fields provided for update');
  }

  const values = Object.values(filtered);

  const sets = keys
    .map((key, index) => `"${key}" = $${index + 1}`)
    .join(', ');

  const { rows } = await getPool().query(
    `UPDATE species
     SET ${sets}
     WHERE species_id = $${keys.length + 1}
     RETURNING ${returningColumns}`,
    [...values, id]
  );

  return rows[0] || null;
};

// Delete species
const remove = async (id) => {
  const { rowCount } = await getPool().query(
    'DELETE FROM species WHERE species_id = $1',
    [id]
  );

  return rowCount > 0;
};

module.exports = {
  getAll,
  getBySpecies,
  getById,
  create,
  update,
  remove
};
