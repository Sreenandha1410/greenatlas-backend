const { Area } = require('../../models');

const getAll = async () => {
  return Area.find().sort({ area: 1 });
};

const getByArea = async (areaName) => {
  return Area.findOne({ area: areaName });
};

const create = async ({ area, area_code, image_url, description, navigation_notes }) => {
  return Area.create({
    area,
    area_code,
    image_url: image_url || null,
    description: description || null,
    navigation_notes: navigation_notes || null,
  });
};

const updateInfo = async (areaName, data = {}) => {
  const updates = {};
  for (const key of ['image_url', 'description', 'navigation_notes']) {
    if (data[key] !== undefined) {
      updates[key] = data[key] || null;
    }
  }
  if (!Object.keys(updates).length) return Area.findOne({ area: areaName });

  return Area.findOneAndUpdate(
    { area: areaName },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
};

const remove = async (areaName) => {
  const res = await Area.deleteOne({ area: areaName });
  return res.deletedCount > 0;
};

module.exports = { getAll, getByArea, create, updateInfo, remove };
