const mongoose = require('mongoose');
const { TreeImage } = require('../../models');

const getByTreeId = async (treeId) => {
  if (typeof treeId !== 'string' || !treeId.trim()) return [];
  return TreeImage.find({ tree_id: treeId.trim() }).sort({ is_primary: -1, created_at: 1, _id: 1 });
};

const create = async (treeId, { image_url, caption, is_primary } = {}) => {
  const doc = await TreeImage.create({
    tree_id: String(treeId).trim(),
    image_url,
    caption: caption || null,
    is_primary: Boolean(is_primary),
  });
  return doc.toJSON();
};

const remove = async (imgId, treeId) => {
  if (!mongoose.Types.ObjectId.isValid(imgId)) return;
  if (typeof treeId !== 'string' || !treeId.trim()) return;
  await TreeImage.deleteOne({ _id: imgId, tree_id: treeId.trim() });
};

module.exports = { getByTreeId, create, remove };
