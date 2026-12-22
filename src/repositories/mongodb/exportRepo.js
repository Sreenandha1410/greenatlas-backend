const models = require('../../models');

const TABLE_TO_MODEL = {
  trees: models.Tree,
  species: models.Species,
  areas: models.Area,
  complaints: models.Complaint,
  tree_images: models.TreeImage,
  tree_location_history: models.TreeLocationHistory,
  page_views: models.PageView,
  users: models.User,
  tree_boards: models.TreeBoard,
};

const exportTableRows = async (tableName) => {
  const Model = TABLE_TO_MODEL[tableName];
  if (!Model) return [];
  const projection = tableName === 'users' ? { password_hash: 0, password: 0 } : undefined;
  const docs = await Model.find({}, projection).lean();
  return docs.map((d) => {
    const copy = { ...d, id: String(d._id) };
    delete copy._id;
    return copy;
  });
};

module.exports = { exportTableRows };
