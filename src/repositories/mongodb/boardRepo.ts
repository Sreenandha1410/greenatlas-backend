import { TreeBoard, Tree, Species } from '../../models';
import { nextInt32Id, parseInt32Id } from './idRepo';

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
  return Species.findOne({ genus, species: rest.join(' ') }, 'flora_type').lean();
};

export async function getAll({
  status,
  type,
  area,
  search,
  flora_type,
}: Record<string, any> = {}) {
  const filter: Record<string, any> = {};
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

  const treeMap = new Map(trees.map((t: any) => [t.tree_id, t]));
  const speciesMap = buildSpeciesMap(speciesList);

  let results = boards.map((b: any) => {
    const t: any = treeMap.get(b.primary_tree_id) || {};
    const s: any = speciesMap.get(t.botanical_name) || {};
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

export async function getById(id: string) {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  const b: any = await TreeBoard.findById(numericId).lean();
  if (!b) return null;

  const t: any = (await Tree.findOne({ tree_id: b.primary_tree_id }).lean()) || {};
  const s: any = (await findSpeciesByBotanical(t.botanical_name)) || {};

  return {
    ...b,
    id: String(b._id),
    group_tree_ids: b.group_tree_ids || [],
    common_name: t.common_name ?? null,
    botanical_name: t.botanical_name ?? null,
    flora_type: s.flora_type || 'tree',
  };
}

export async function getStats() {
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

export async function getMissingTrees() {
  const [boards, speciesList] = await Promise.all([
    TreeBoard.find({}, 'primary_tree_id group_tree_ids').lean(),
    Species.find({}, 'genus species flora_type').lean(),
  ]);

  const boardedIds = new Set<string>();
  for (const b of boards as any[]) {
    if (b.primary_tree_id) boardedIds.add(b.primary_tree_id);
    if (Array.isArray(b.group_tree_ids)) {
      for (const gid of b.group_tree_ids) boardedIds.add(gid);
    }
  }

  const trees = await Tree.find({ tree_id: { $nin: Array.from(boardedIds) } })
    .sort({ tree_id: 1, area: 1, common_name: 1 })
    .lean();

  const speciesMap = buildSpeciesMap(speciesList);

  return trees.map((t: any) => {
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

export async function bulkCreate(treeIds: string[]) {
  if (!Array.isArray(treeIds) || !treeIds.length) {
    return { created: 0, skipped: 0 };
  }

  const cleanIds = treeIds.map((id) => String(id).trim()).filter(Boolean);
  const trees = await Tree.find({ tree_id: { $in: cleanIds } }).lean();
  if (!trees.length) {
    return { created: 0, skipped: cleanIds.length };
  }

  const ops = await Promise.all(trees.map(async (t: any) => {
    const nextId = await nextInt32Id('tree_boards');
    return {
      updateOne: {
        filter: { board_id: `BRD-${t.tree_id}` },
        update: {
          $setOnInsert: {
            _id: nextId,
            id: nextId,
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
    };
  }));

  const res = await TreeBoard.bulkWrite(ops as any, { ordered: false });
  const createdCount = res.upsertedCount || 0;
  return { created: createdCount, skipped: cleanIds.length - createdCount };
}

export async function create(data: Record<string, any> = {}) {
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

  const cleanPrimary = typeof primary_tree_id === 'string' ? primary_tree_id.trim() : '';
  if (!cleanPrimary) throw new Error('primary_tree_id is required');
  const board_id = board_type === 'group' ? `GRP-${cleanPrimary}` : `BRD-${cleanPrimary}`;
  const relatedIds = Array.isArray(group_tree_ids) ? group_tree_ids.map((v: any) => String(v).trim()).filter(Boolean) : [];
  const requiredIds = Array.from(new Set([cleanPrimary, ...relatedIds]));
  const foundTrees = await Tree.countDocuments({ tree_id: { $in: requiredIds } });
  if (foundTrees !== requiredIds.length) throw new Error('One or more referenced trees do not exist');
  const nextId = await nextInt32Id('tree_boards');
  const doc = await TreeBoard.create({
    _id: nextId,
    id: nextId,
    board_id,
    primary_tree_id: cleanPrimary,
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

export async function update(id: string, data: Record<string, any> = {}) {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  const allowed = [
    'status', 'group_tree_ids', 'group_count', 'location_description',
    'area', 'installed_date', 'last_checked', 'installed_by', 'notes',
  ];

  const updates: Record<string, any> = {};
  for (const key of allowed) {
    if (data[key] !== undefined) {
      let val = data[key];
      if ((key === 'installed_date' || key === 'last_checked') && val === '') val = null;
      updates[key] = val;
    }
  }

  if (Array.isArray(updates.group_tree_ids)) {
    const ids = updates.group_tree_ids.map((v: any) => String(v).trim()).filter(Boolean);
    if (ids.length !== updates.group_tree_ids.length) throw new Error('group_tree_ids must contain non-empty tree IDs');
    const count = await Tree.countDocuments({ tree_id: { $in: Array.from(new Set(ids)) } });
    if (count !== new Set(ids).size) throw new Error('One or more referenced trees do not exist');
    updates.group_tree_ids = ids;
  }
  if (!Object.keys(updates).length) return getById(id);

  const doc = await TreeBoard.findByIdAndUpdate(
    numericId,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

export async function updateStatus(id: string, status: string) {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  const doc = await TreeBoard.findByIdAndUpdate(
    numericId,
    { $set: { status } },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

export async function updateDates(
  id: string,
  { installed_date, last_checked }: Record<string, any> = {}
) {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  const updates: Record<string, any> = {};
  if (installed_date !== undefined) updates.installed_date = installed_date || null;
  if (last_checked !== undefined) updates.last_checked = last_checked || null;

  if (!Object.keys(updates).length) return getById(id);

  const doc = await TreeBoard.findByIdAndUpdate(
    numericId,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  return doc ? doc.toJSON() : null;
}

export async function remove(id: string) {
  const numericId = parseInt32Id(id);
  if (numericId === null) return;
  await TreeBoard.findByIdAndDelete(numericId);
}
