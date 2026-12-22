const mongoose = require('mongoose');
const { User } = require('../../models');

const findByUsername = async (username) => {
  if (typeof username !== 'string' || !username.trim()) return null;
  return User.findOne({ username: username.trim() });
};

const findById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return User.findById(id);
};

const updatePassword = async (id, passwordHash) => {
  if (!mongoose.Types.ObjectId.isValid(id)) return;
  await User.findByIdAndUpdate(
    id,
    { $set: { password_hash: passwordHash } },
    { runValidators: true }
  );
};

module.exports = { findByUsername, findById, updatePassword };
