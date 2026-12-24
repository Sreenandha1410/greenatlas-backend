import * as models from '../../models';

const TABLE_TO_MODEL: Record<string, any> = {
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

export const exportTableRows = async (tableName: string): Promise<Record<string, any>[]> => {
  const Model = TABLE_TO_MODEL[tableName];
  if (!Model) return [];
  const projection = tableName === 'users' ? { password_hash: 0, password: 0 } : undefined;
  const docs = await Model.find({}, projection).lean();
  return docs.map((d: any) => {
    const copy = { ...d, id: String(d._id) };
    delete copy._id;
    return copy;
  });
};
