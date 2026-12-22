const mongoose = require('mongoose');
const { TreeBoard, Tree, Species } = require('../../models');

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildSpeciesMap = (speciesList) => {
  const map = new Map();
  for (const s of speciesList) {
    const key = `${s.genus || ''} ${s.species || ''}`.trim();
    if (key && !map.has(key)) map.set(key, s);
  }
  return map;
};

const findSpeciesByBotanical = async (botanicalName) => {
  if (typeof botanicalName !== 'string' || !botanicalName.trim()) return null;
  const parts = botanicalName.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const [genus, ...rest] = parts;
  return Species.findOne({ genus, species: rest.join(' ') }, 'flora_type').lean();
};

async function getAll({ status, type, area, search, flora_type } = {}) {
  const filter = {};
  if (typeof status === 'string' && status.trim()) filter.status = status.trim();
  if (typeof type === 'string' && type.trim()) filter.board_type = type.trim();
  if (typeof area === 'string' && area.trim()) {
    filter.area = new RegExp(escapeRegex(area.trim()), 'i');
  }

  const [boards, trees, speciesList] = await Promise.all([
    TreeBoard.find(filter).sort({ created_at: -1 }).lean(),
    Tree.find({}, 'tree_id common_name botanical_name').lean(),
    Species.find({}, 'genus species flora_type').lean(),
  ]);

  const treeMap = new Map(trees.map((t) => [t.tree_id, t]));
  const speciesMap = buildSpeciesMap(speciesList);

  let results = boards.map((b) => {
    const t = treeMap.get(b.primary_tree_id) || {};
    const s = speciesMap.get(t.botanical_name) || {};
    return {
      ...b,
      id: String(b._id),
      group_tree_ids: b.group_tree_ids || [],
      common_name: t.common_name ?? null,
      botanical_name: t.botanical_name ?? null,
      flora_type: s.flora_type || 'tree',
    };
  });

  if (typeof flora_type === 'string' && flora_type.trim()) {
    results = results.filter((r) => r.flora_type === flora_type.trim());
  }

  if (typeof search === 'string' && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    results = results.filter(
      (r) =>
        rx.test(r.board_id || '') ||
        rx.test(r.primary_tree_id || '') ||
        rx.test(r.common_name || '') ||
        rx.test(r.area || '')
    );
  }

  return results;
}

async function getById(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const b = await TreeBoard.findById(id).lean();
  if (!b) return null;

  const t = (await Tree.findOne({ tree_id: b.primary_tree_id }).lean()) || {};
  const s = (await findSpeciesByBotanical(t.botanical_name)) || {};

  return {
    ...b,
    id: String(b._id),
    group_tree_ids: b.group_tree_ids || [],
    common_name: t.common_name ?? null,
    botanical_name: t.botanical_name ?? null,
    flora_type: s.flora_type || 'tree',
  };
}

async function getStats() {
  const [agg] = await TreeBoard.aggregate([
    {
      $group: {
        _id: null,
        need_fix: { $sum: { $cond: [{ $eq: ['$status', 'Need to Fix'] }, 1, 0] } },
        fixed: { $sum: { $cond: [{ $eq: ['$status', 'Board Fixed'] }, 1, 0] } },
        maintenance: { $sum: { $cond: [{ $eq: ['$status', 'Requires Maintenance'] }, 1, 0] } },
        individual: { $sum: { $cond: [{ $eq: ['$board_type', 'individual'] }, 1, 0] } },
        group_boards: { $sum: { $cond: [{ $eq: ['$board_type', 'group'] }, 1, 0] } },
        total: { $sum: 1 },
      },
    },
  ]);

  return (
    agg || {
      need_fix: 0,
      fixed: 0,
      maintenance: 0,
      individual: 0,
      group_boards: 0,
      total: 0,
    }
  );
}

async function getMissingTrees() {
  const [boards, speciesList] = await Promise.all([
    TreeBoard.find({}, 'primary_tree_id group_tree_ids').lean(),
    Species.find({}, 'genus species flora_type').lean(),
  ]);

  const boardedIds = new Set();
  for (const b of boards) {
    if (b.primary_tree_id) boardedIds.add(b.primary_tree_id);
    if (Array.isArray(b.group_tree_ids)) {
      for (const gid of b.group_tree_ids) boardedIds.add(gid);
    }
  }

  const trees = await Tree.find({ tree_id: { $nin: Array.from(boardedIds) } })
    .sort({ tree_id: 1, area: 1, common_name: 1 })
    .lean();

  const speciesMap = buildSpeciesMap(speciesList);

  return trees.map((t) => {
    const s = speciesMap.get(t.botanical_name) || {};
    return {
      tree_id: t.tree_id,
      common_name: t.common_name,
      botanical_name: t.botanical_name,
      area: t.area,
      flora_type: s.flora_type || 'tree',
    };
  });
}

async function bulkCreate(treeIds) {
  if (!Array.isArray(treeIds) || !treeIds.length) {
    return { created: 0, skipped: 0 };
  }

  const cleanIds = treeIds.map((id) => String(id).trim()).filter(Boolean);
  const trees = await Tree.find({ tree_id: { $in: cleanIds } }).lean();
  if (!trees.length) {
    return { created: 0, skipped: cleanIds.length };
  }

  const ops = trees.map((t) => ({
    updateOne: {
      filter: { board_id: `BRD-${t.tree_id}` },
      update: {
        $setOnInsert: {
          board_id: `BRD-${t.tree_id}`,
          primary_tree_id: t.tree_id,
          board_type: 'individual',
          status: 'Need to Fix',
          group_tree_ids: [],
          group_count: 1,
          area: t.area || null,
        },
      },
      upsert: true,
    },
  }));

  const res = await TreeBoard.bulkWrite(ops, { ordered: false });
  const createdCount = res.upsertedCount || 0;
  return { created: createdCount, skipped: cleanIds.length - createdCount };
}

async function create(data = {}) {
  const {
    primary_tree_id,
    board_type = 'individual',
    status = 'Need to Fix',
    group_tree_ids = [],
    group_count = 1,
    location_description,
    area,
    installed_date,
    last_checked,
    installed_by,
    notes,
  } = data;

  const board_id =
    board_type === 'group' ? `GRP-${primary_tree_id}` : `BRD-${primary_tree_id}`;

  const doc = await TreeBoard.create({
    board_id,
    primary_tree_id,
    board_type,
    status,
    group_tree_ids: Array.isArray(group_tree_ids) ? group_tree_ids : [],
    group_count,
    location_description: location_description || null,
    area: area || null,
    installed_date: installed_date || null,
    last_checked: last_checked || null,
    installed_by: installed_by || null,
    notes: notes || null,
  });

  return doc.toJSON();
}

async function update(id, data = {}) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const allowed = [
    'status', 'group_tree_ids', 'group_count', 'location_description',
    'area', 'installed_date', 'last_checked', 'installed_by', 'notes',
  ];

  const updates = {};
  for (const key of allowed) {
    if (data[key] !== undefined) {
      let val = data[key];
      if ((key === 'installed_date' || key === 'last_checked') && val === '') val = null;
      updates[key] = val;
    }
  }

  if (!Object.keys(updates).length) return getById(id);

  const doc = await TreeBoard.findByIdAndUpdate(
    id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

async function updateStatus(id, status) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await TreeBoard.findByIdAndUpdate(
    id,
    { $set: { status } },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

async function updateDates(id, { installed_date, last_checked } = {}) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const updates = {};
  if (installed_date !== undefined) updates.installed_date = installed_date || null;
  if (last_checked !== undefined) updates.last_checked = last_checked || null;

  if (!Object.keys(updates).length) return getById(id);

  const doc = await TreeBoard.findByIdAndUpdate(
    id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

async function remove(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) return;
  await TreeBoard.findByIdAndDelete(id);
}

module.exports = {
  getAll,
  getById,
  getStats,
  getMissingTrees,
  bulkCreate,
  create,
  update,
  updateStatus,
  updateDates,
  remove,
};
