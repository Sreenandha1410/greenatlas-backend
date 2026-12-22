const {
  Tree,
  Species,
  Area,
  TreeImage,
  TreeLocationHistory,
  TreeBoard,
  PageView,
} = require('../../models');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildSpeciesMap = (speciesList) => {
  const map = new Map();
  for (const s of speciesList) {
    const key = `${s.genus || ''} ${s.species || ''}`.trim();
    if (key && !map.has(key)) map.set(key, s);
  }
  return map;
};

const haversineMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const getAll = async ({ search, area, family } = {}) => {
  const filter = {};
  if (area) filter.area = area;
  if (family) filter.family = family;

  const [trees, speciesList, areaList] = await Promise.all([
    Tree.find(filter).lean(),
    Species.find().lean(),
    Area.find().lean(),
  ]);

  const speciesMap = buildSpeciesMap(speciesList);
  const areaMap = new Map(areaList.map((a) => [a.area, a]));

  let results = trees.map((t) => {
    const s = speciesMap.get(t.botanical_name) || {};
    const a = areaMap.get(t.area) || {};
    return {
      tree_id: t.tree_id,
      botanical_name: t.botanical_name,
      common_name: t.common_name,
      family: t.family,
      area: t.area,
      latitude: t.latitude,
      longitude: t.longitude,
      age: t.age,
      notes: t.notes,
      tamil_name: s.tamil_name ?? null,
      general_description: s.general_description ?? null,
      avg_height: s.avg_height ?? null,
      flowering_season: s.flowering_season ?? null,
      native_exotic: s.native_exotic ?? null,
      conservation_status: s.conservation_status ?? null,
      species_image_url: s.image_url ?? null,
      o2_produced_daily: s.o2_produced_daily ?? null,
      co2_absorbed_daily: s.co2_absorbed_daily ?? null,
      area_code: a.area_code ?? null,
      image_link: t.image_link,
      flora_type: s.flora_type ?? null,
    };
  });

  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    results = results.filter(
      (r) =>
        rx.test(r.common_name || '') ||
        rx.test(r.botanical_name || '') ||
        rx.test(r.area || '') ||
        rx.test(r.family || '') ||
        rx.test(r.tree_id || '') ||
        rx.test(r.tamil_name || '')
    );
  }

  return results;
};

const getById = async (id) => {
  const t = await Tree.findOne({ tree_id: id }).lean();
  if (!t) return null;

  const [speciesList, areaDoc] = await Promise.all([
    Species.find().lean(),
    t.area ? Area.findOne({ area: t.area }).lean() : null,
  ]);

  const speciesMap = buildSpeciesMap(speciesList);
  const s = speciesMap.get(t.botanical_name) || {};

  return {
    ...t,
    id: String(t._id),
    tamil_name: s.tamil_name ?? null,
    general_description: s.general_description ?? null,
    avg_height: s.avg_height ?? null,
    lifespan: s.lifespan ?? null,
    growth_rate: s.growth_rate ?? null,
    flowering_season: s.flowering_season ?? null,
    fruiting_season: s.fruiting_season ?? null,
    native_exotic: s.native_exotic ?? null,
    pollination_method: s.pollination_method ?? null,
    wildlife_supported: s.wildlife_supported ?? null,
    ecological_importance: s.ecological_importance ?? null,
    medicinal_uses: s.medicinal_uses ?? null,
    economic_uses: s.economic_uses ?? null,
    environmental_benefits: s.environmental_benefits ?? null,
    cultural_significance: s.cultural_significance ?? null,
    interesting_facts: s.interesting_facts ?? null,
    conservation_status: s.conservation_status ?? null,
    kingdom: s.kingdom ?? null,
    division: s.division ?? null,
    class: s.class ?? null,
    order: s.order_name ?? null,
    order_name: s.order_name ?? null,
    genus: s.genus ?? null,
    species: s.species ?? null,
    origin: s.origin ?? null,
    species_image_url: s.image_url ?? null,
    o2_produced_daily: s.o2_produced_daily ?? null,
    co2_absorbed_daily: s.co2_absorbed_daily ?? null,
    flora_type: s.flora_type ?? null,
    area_code: areaDoc ? areaDoc.area_code : null,
  };
};

const create = async (data) => {
  const {
    tree_id,
    botanical_name,
    common_name,
    family,
    area,
    latitude,
    longitude,
    age,
    notes,
    image_link,
  } = data;

  return Tree.create({
    tree_id,
    botanical_name,
    common_name,
    family,
    area,
    latitude,
    longitude,
    age,
    notes,
    image_link,
  });
};

const ALLOWED_TREE_FIELDS = [
  'botanical_name', 'common_name', 'family', 'area',
  'latitude', 'longitude', 'age', 'notes', 'image_link',
];

const update = async (id, data = {}) => {
  const updates = {};
  for (const key of ALLOWED_TREE_FIELDS) {
    if (data[key] !== undefined) {
      updates[key] = data[key];
    }
  }
  if (!Object.keys(updates).length) return Tree.findOne({ tree_id: id });

  return Tree.findOneAndUpdate(
    { tree_id: id },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

const updateLocation = async (id, latitude, longitude) => {
  return Tree.findOneAndUpdate(
    { tree_id: id },
    { $set: { latitude, longitude } },
    { new: true, projection: { tree_id: 1, latitude: 1, longitude: 1, _id: 0 } }
  );
};

const remove = async (id) => {
  await Promise.all([
    Tree.deleteOne({ tree_id: id }),
    TreeImage.deleteMany({ tree_id: id }),
    TreeLocationHistory.deleteMany({ tree_id: id }),
    TreeBoard.deleteMany({ primary_tree_id: id }),
    TreeBoard.updateMany(
      { group_tree_ids: id },
      { $pull: { group_tree_ids: id } }
    ),
  ]);
};

const getNearby = async (treeId, radiusMeters = 100) => {
  const ref = await Tree.findOne({ tree_id: treeId }).lean();
  if (!ref || ref.latitude == null || ref.longitude == null) return [];

  const [candidates, images] = await Promise.all([
    Tree.find({
      tree_id: { $ne: treeId },
      latitude: { $ne: null },
      longitude: { $ne: null },
    }).lean(),
    TreeImage.find().sort({ is_primary: -1, created_at: 1, _id: 1 }).lean(),
  ]);

  const primaryImageMap = new Map();
  for (const img of images) {
    if (!primaryImageMap.has(img.tree_id)) {
      primaryImageMap.set(img.tree_id, img.image_url);
    }
  }

  return candidates
    .map((t) => ({
      tree_id: t.tree_id,
      common_name: t.common_name,
      botanical_name: t.botanical_name,
      family: t.family,
      area: t.area,
      image_link: primaryImageMap.get(t.tree_id) || t.image_link,
      distance_m: Math.round(
        haversineMeters(ref.latitude, ref.longitude, t.latitude, t.longitude)
      ),
    }))
    .filter((t) => t.distance_m < radiusMeters)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 5);
};

const getStats = async () => {
  const [trees, species, areas] = await Promise.all([
    Tree.countDocuments(),
    Species.countDocuments(),
    Area.countDocuments(),
  ]);
  return { trees, species, areas };
};

const getDetailedStats = async () => {
  const [byArea, byFamily, nativeExotic, conservation] = await Promise.all([
    Tree.aggregate([
      { $group: { _id: '$area', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, area: '$_id', count: 1 } },
    ]),
    Tree.aggregate([
      { $match: { family: { $ne: null } } },
      { $group: { _id: '$family', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { _id: 0, family: '$_id', count: 1 } },
    ]),
    Species.aggregate([
      { $match: { native_exotic: { $ne: null } } },
      { $group: { _id: '$native_exotic', count: { $sum: 1 } } },
      { $project: { _id: 0, native_exotic: '$_id', count: 1 } },
    ]),
    Species.aggregate([
      { $match: { conservation_status: { $ne: null } } },
      { $group: { _id: '$conservation_status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $project: { _id: 0, conservation_status: '$_id', count: 1 } },
    ]),
  ]);

  return { byArea, byFamily, nativeExotic, conservation };
};

const getGallery = async () => {
  const [images, trees] = await Promise.all([
    TreeImage.find().sort({ is_primary: -1, created_at: 1, _id: 1 }).lean(),
    Tree.find({}, 'tree_id common_name botanical_name area').lean(),
  ]);

  const treeMap = new Map(trees.map((t) => [t.tree_id, t]));
  const rows = [];
  for (const ti of images) {
    const t = treeMap.get(ti.tree_id);
    if (!t) continue;
    rows.push({
      image_url: ti.image_url,
      caption: ti.caption,
      is_primary: ti.is_primary,
      tree_id: t.tree_id,
      common_name: t.common_name,
      botanical_name: t.botanical_name,
      area: t.area,
    });
  }
  return rows;
};

const recordView = async (data = {}) => {
  const path = typeof data === 'string' ? data : data.path || '/';
  await PageView.create({
    path,
    device_type: data.device_type || 'desktop',
    browser: data.browser || 'Unknown',
    os: data.os || 'Unknown',
    source: data.source || 'web',
  });
  return PageView.countDocuments();
};

const getViewCount = async () => {
  return PageView.countDocuments();
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  updateLocation,
  remove,
  getNearby,
  getStats,
  getDetailedStats,
  getGallery,
  recordView,
  getViewCount,
};
