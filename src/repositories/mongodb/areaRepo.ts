import { Area } from '../../models';

export const getAll = async () => {
  return Area.find().sort({ area: 1 });
};

export const getByArea = async (areaName: string) => {
  if (typeof areaName !== 'string' || !areaName.trim()) return null;
  return Area.findOne({ area: areaName.trim() });
};

export const create = async ({
  area,
  area_code,
  image_url,
  description,
  navigation_notes,
}: {
  area: string;
  area_code?: string | null;
  image_url?: string | null;
  description?: string | null;
  navigation_notes?: string | null;
}) => {
  const cleanArea = String(area || '').trim();
  const cleanCode = area_code ? String(area_code).trim().toUpperCase() : '';
  if (!cleanArea || !cleanCode) throw new Error('area and area_code are required');
  return Area.create({
    _id: cleanArea,
    area: cleanArea,
    area_code: cleanCode,
    image_url: image_url || null,
    description: description || null,
    navigation_notes: navigation_notes || null,
  });
};

export const updateInfo = async (
  areaName: string,
  data: Record<string, any> = {}
) => {
  if (typeof areaName !== 'string' || !areaName.trim()) return null;
  const updates: Record<string, any> = {};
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

export const remove = async (areaName: string): Promise<boolean> => {
  if (typeof areaName !== 'string' || !areaName.trim()) return false;
  const res = await Area.deleteOne({ area: areaName.trim() });
  return res.deletedCount > 0;
};
