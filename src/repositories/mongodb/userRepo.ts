import { User } from '../../models';
import { parseInt32Id } from './idRepo';
export const findByUsername = async (username: string) => {
  if (typeof username !== 'string' || !username.trim()) return null;
  return User.findOne({ username: username.trim() }).select('+password_hash');
};
export const findById = async (id: string | number) => {
  const numericId = parseInt32Id(id);
  if (numericId === null) return null;
  return User.findById(numericId).select('+password_hash');
};
export const updatePassword = async (id: string | number, passwordHash: string) => {
  const numericId = parseInt32Id(id);
  if (numericId === null || typeof passwordHash !== 'string' || !passwordHash) return null;
  return User.findByIdAndUpdate(numericId, { $set: { password_hash: passwordHash } }, { runValidators: true });
};
