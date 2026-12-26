import { TreeImage, Tree } from '../../models';
import { nextInt32Id, parseInt32Id } from './idRepo';
export const getByTreeId = async (treeId: string) => {
  if (typeof treeId !== 'string' || !treeId.trim()) return [];
  return TreeImage.find({ tree_id: treeId.trim() }).sort({ is_primary: -1, created_at: 1, _id: 1 });
};
export const create = async (treeId: string, { image_url, caption, is_primary, media_type }: { image_url: string; caption?: string | null; is_primary?: boolean; media_type?: string | null }) => {
  const cleanTreeId = String(treeId || '').trim();
  if (!cleanTreeId) throw new Error('tree_id is required');
  if (!(await Tree.exists({ tree_id: cleanTreeId }))) throw new Error('Referenced tree does not exist');
  if (typeof image_url !== 'string' || !image_url.trim()) throw new Error('image_url is required');
  const nextId = await nextInt32Id('tree_images');
  const doc = await TreeImage.create({ _id: nextId, id: nextId, tree_id: cleanTreeId,
    image_url: image_url.trim(), caption: caption || null, is_primary: Boolean(is_primary), media_type: media_type || null });
  return doc.toJSON();
};
export const remove = async (imgId: string, treeId: string) => {
  const numericId = parseInt32Id(imgId);
  if (numericId === null || typeof treeId !== 'string' || !treeId.trim()) return;
  await TreeImage.deleteOne({ _id: numericId, tree_id: treeId.trim() });
};
