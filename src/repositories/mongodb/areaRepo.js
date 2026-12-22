const { Area } = require('../../models');

const getAll = async () => {
  return Area.find().sort({ area: 1 });
};

const getByArea = async (areaName) => {
  if (typeof areaName !== 'string' || !areaName.trim()) return null;
  return Area.findOne({ area: areaName.trim() });
};

const create = async ({ area, area_code, image_url, description, navigation_notes }) => {
  return Area.create({
    area: String(area).trim(),
    area_code: area_code ? String(area_code).trim().toUpperCase() : null,
    image_url: image_url || null,
    description: description || null,
    navigation_notes: navigation_notes || null,
  });
};

const updateInfo = async (areaName, data = {}) => {
  if (typeof areaName !== 'string' || !areaName.trim()) return null;
  const updates = {};
  for (const key of ['image_url', 'description', 'navigation_notes']) {
    if (data[key] !== undefined) {
      updates[key] = data[key] || null;
    }
  }
  if (!Object.keys(updates).length) return Area.findOne({ area: areaName.trim() });

  return Area.findOneAndUpdate(
    { area: areaName.trim() },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

const remove = async (areaName) => {
  if (typeof areaName !== 'string' || !areaName.trim()) return false;
  const res = await Area.deleteOne({ area: areaName.trim() });
  return res.deletedCount > 0;
};

module.exports = { getAll, getByArea, create, updateInfo, remove };
