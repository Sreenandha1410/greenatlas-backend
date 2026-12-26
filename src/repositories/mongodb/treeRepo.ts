import {
  Tree,
  Species,
  Area,
  TreeImage,
  TreeLocationHistory,
  TreeBoard,
  PageView,
} from '../../models';
import mongoose from 'mongoose';
import { nextInt32Id } from './idRepo';

const ALLOWED_TREE_FIELDS = [
  'botanical_name', 'common_name', 'family', 'area',
  'latitude', 'longitude', 'age', 'timestamp', 'notes', 'image_link',
];

const escapeRegex = (str: string): string =>
  String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildSpeciesMap = (speciesList: any[]) => {
  const map = new Map<string, any>();
  for (const s of speciesList) {
    const key = `${s.genus || ''} ${s.species || ''}`.trim();
    if (key && !map.has(key)) map.set(key, s);
  }
  return map;
};

const findSpeciesByBotanical = async (botanicalName?: string | null) => {
  if (typeof botanicalName !== 'string' || !botanicalName.trim()) return null;
  const parts = botanicalName.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const [genus, ...rest] = parts;
  return Species.findOne({ genus, species: rest.join(' ') }).lean();
};

const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const getAll = async ({ search, area, family }: Record<string, any> = {}) => {
  const filter: Record<string, any> = {};
  if (typeof area === 'string' && area.trim()) filter.area = area.trim();
  if (typeof family === 'string' && family.trim()) filter.family = family.trim();

  const [trees, speciesList, areaList] = await Promise.all([
    Tree.find(filter).lean(),
    Species.find().lean(),
    Area.find().lean(),
  ]);

  const speciesMap = buildSpeciesMap(speciesList);
  const areaMap = new Map(areaList.map((a: any) => [a.area, a]));

  let results = trees.map((t: any) => {
    const s: any = speciesMap.get(t.botanical_name) || {};
    const a: any = areaMap.get(t.area) || {};
    return {
      tree_id: t.tree_id,
      botanical_name: t.botanical_name,
      common_name: t.common_name,
      family: t.family,
      area: t.area,
      latitude: t.latitude,
      longitude: t.longitude,
      age: t.age,
      timestamp: t.timestamp ?? null,
      notes: t.notes,
      tamil_name: s.tamil_name ?? null,
      general_description: s.general_description ?? null,
      avg_height: s.avg_height ?? null,
      flowering_season: s.flowering_season ?? null,
      native_exotic: s.native_exotic ?? null,
      conservation_status: s.conservation_status ?? null,
      species_image_url: s.image_url ?? null,
      o2_produced: s.o2_produced ?? null,
      co2_absorbed: s.co2_absorbed ?? null,
      o2_produced_daily: s.o2_produced_daily ?? null,
      co2_absorbed_daily: s.co2_absorbed_daily ?? null,
      area_code: a.area_code ?? null,
      image_link: t.image_link,
      flora_type: s.flora_type ?? null,
    };
  });

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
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

export const getById = async (id: string) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  const t: any = await Tree.findOne({ tree_id: id.trim() }).lean();
  if (!t) return null;

  const [speciesDoc, areaDoc] = await Promise.all([
    findSpeciesByBotanical(t.botanical_name),
    t.area ? Area.findOne({ area: t.area }).lean() : null,
  ]);

  const s: any = speciesDoc || {};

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
    order: s.order ?? null,
    genus: s.genus ?? null,
    species: s.species ?? null,
    origin: s.origin ?? null,
    species_image_url: s.image_url ?? null,
    o2_produced: s.o2_produced ?? null,
    co2_absorbed: s.co2_absorbed ?? null,
    o2_produced_daily: s.o2_produced_daily ?? null,
    co2_absorbed_daily: s.co2_absorbed_daily ?? null,
    flora_type: s.flora_type ?? null,
    area_code: areaDoc ? (areaDoc as any).area_code : null,
  };
};

export const create = async (data: Record<string, any> = {}) => {
  const cleanTreeId = typeof data.tree_id === 'string' ? data.tree_id.trim() : '';
  if (!cleanTreeId) throw new Error('tree_id is required');
  const doc: Record<string, any> = { _id: cleanTreeId, tree_id: cleanTreeId };
  for (const key of ALLOWED_TREE_FIELDS) {
    if (data[key] !== undefined) doc[key] = data[key];
  }
  return Tree.create(doc);
};

export const update = async (id: string, data: Record<string, any> = {}) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  const updates: Record<string, any> = {};
  for (const key of ALLOWED_TREE_FIELDS) {
    if (data[key] !== undefined) {
      updates[key] = data[key];
    }
  }
  if (!Object.keys(updates).length) return Tree.findOne({ tree_id: id.trim() });

  return Tree.findOneAndUpdate(
    { tree_id: id.trim() },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

export const updateLocation = async (id: string, latitude: number, longitude: number) => {
  if (typeof id !== 'string' || !id.trim()) return null;
  return Tree.findOneAndUpdate(
    { tree_id: id.trim() },
    { $set: { latitude, longitude } },
    {
      returnDocument: 'after',
      runValidators: true,
      projection: { tree_id: 1, latitude: 1, longitude: 1, _id: 0 },
    }
  );
};

export const remove = async (id: string) => {
  if (typeof id !== 'string' || !id.trim()) return;
  const cleanId = id.trim();
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Tree.deleteOne({ tree_id: cleanId }, { session });
      await TreeImage.deleteMany({ tree_id: cleanId }, { session });
      await TreeLocationHistory.deleteMany({ tree_id: cleanId }, { session });
      await TreeBoard.deleteMany({ primary_tree_id: cleanId }, { session });
      await TreeBoard.updateMany({ group_tree_ids: cleanId }, { $pull: { group_tree_ids: cleanId } }, { session });
    });
  } finally {
    await session.endSession();
  }
};

export const getNearby = async (treeId: string, radiusMeters = 100) => {
  if (typeof treeId !== 'string' || !treeId.trim()) return [];
  const cleanId = treeId.trim();
  const ref: any = await Tree.findOne({ tree_id: cleanId }).lean();
  if (!ref || ref.latitude == null || ref.longitude == null) return [];

  const candidates = await Tree.find({
    tree_id: { $ne: cleanId },
    latitude: { $ne: null },
    longitude: { $ne: null },
  }).lean();

  const nearby = candidates
    .map((t: any) => ({
      t,
      distance_m: Math.round(
        haversineMeters(ref.latitude, ref.longitude, t.latitude, t.longitude)
      ),
    }))
    .filter((x) => x.distance_m < radiusMeters)
    .sort((a, b) => a.distance_m - b.distance_m)
    .slice(0, 5);

  if (!nearby.length) return [];

  const nearbyIds = nearby.map((x) => x.t.tree_id);
  const images = await TreeImage.find({ tree_id: { $in: nearbyIds } })
    .sort({ is_primary: -1, created_at: 1, _id: 1 })
    .lean();

  const primaryImageMap = new Map<string, string>();
  for (const img of images as any[]) {
    if (!primaryImageMap.has(img.tree_id)) {
      primaryImageMap.set(img.tree_id, img.image_url);
    }
  }

  return nearby.map(({ t, distance_m }) => ({
    tree_id: t.tree_id,
    common_name: t.common_name,
    botanical_name: t.botanical_name,
    family: t.family,
    area: t.area,
    image_link: primaryImageMap.get(t.tree_id) || t.image_link,
    distance_m,
  }));
};

export const getStats = async () => {
  const [trees, species, areas] = await Promise.all([
    Tree.countDocuments(),
    Species.countDocuments(),
    Area.countDocuments(),
  ]);
  return { trees, species, areas };
};

export const getDetailedStats = async () => {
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

export const getGallery = async () => {
  const [images, trees] = await Promise.all([
    TreeImage.find().sort({ is_primary: -1, created_at: 1, _id: 1 }).lean(),
    Tree.find({}, 'tree_id common_name botanical_name area').lean(),
  ]);

  const treeMap = new Map(trees.map((t: any) => [t.tree_id, t]));
  const rows: any[] = [];
  for (const ti of images as any[]) {
    const t: any = treeMap.get(ti.tree_id);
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

const sanitizeField = (val: unknown, fallback: string, maxLen = 100): string => {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
};

export const recordView = async (data: any = {}) => {
  const isObj = data && typeof data === 'object';
  const path = typeof data === 'string'
    ? sanitizeField(data, '/', 200)
    : sanitizeField(isObj ? data.path : '/', '/', 200);

  const nextId = await nextInt32Id('page_views');
  await PageView.create({
    _id: nextId,
    id: nextId,
    path,
    device_type: sanitizeField(isObj ? data.device_type : null, 'desktop', 20),
    browser: sanitizeField(isObj ? data.browser : null, 'Unknown', 50),
    os: sanitizeField(isObj ? data.os : null, 'Unknown', 50),
    source: sanitizeField(isObj ? data.source : null, 'web', 20),
    visited_at: new Date(),
  });
  return PageView.countDocuments();
};

export const getViewCount = async () => {
  return PageView.countDocuments();
};
