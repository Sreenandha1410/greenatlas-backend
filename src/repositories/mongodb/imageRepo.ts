import mongoose from 'mongoose';
import { TreeImage } from '../../models';

export const getByTreeId = async (treeId: string) => {
  if (typeof treeId !== 'string' || !treeId.trim()) return [];
  return TreeImage.find({ tree_id: treeId.trim() }).sort({
    is_primary: -1,
    created_at: 1,
    _id: 1,
  });
};

export const create = async (
  treeId: string,
  { image_url, caption, is_primary }: { image_url: string; caption?: string | null; is_primary?: boolean }
) => {
  const doc = await TreeImage.create({
    tree_id: String(treeId).trim(),
    image_url,
    caption: caption || null,
    is_primary: Boolean(is_primary),
  });
  return doc.toJSON();
};

export const remove = async (imgId: string, treeId: string) => {
  if (!mongoose.Types.ObjectId.isValid(imgId)) return;
  if (typeof treeId !== 'string' || !treeId.trim()) return;
  await TreeImage.deleteOne({ _id: imgId, tree_id: treeId.trim() });
};
