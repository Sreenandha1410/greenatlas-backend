import mongoose from 'mongoose';
import { User } from '../../models';

export const findByUsername = async (username: string) => {
  if (typeof username !== 'string' || !username.trim()) return null;
  return User.findOne({ username: username.trim() });
};

export const findById = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return User.findById(id);
};

export const updatePassword = async (id: string, passwordHash: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return;
  await User.findByIdAndUpdate(
    id,
    { $set: { password_hash: passwordHash } },
    { runValidators: true }
  );
};
