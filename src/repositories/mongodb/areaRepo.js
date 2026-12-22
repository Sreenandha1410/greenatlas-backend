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

const updateInfo = async (areaName, { image_url, description, navigation_notes }) => {
  return Area.findOneAndUpdate(
    { area: areaName },
    {
      $set: {
        image_url: image_url || null,
        description: description || null,
        navigation_notes: navigation_notes || null,
      },
    },
    { new: true }
  );
};

const remove = async (areaName) => {
  const res = await Area.deleteOne({ area: areaName });
  return res.deletedCount > 0;
};

module.exports = { getAll, getByArea, create, updateInfo, remove };
