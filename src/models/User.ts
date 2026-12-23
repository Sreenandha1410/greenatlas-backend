import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  username: string;
  password_hash: string;
  role: string;
  created_at: Date;
}

const userSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true },
    password_hash: { type: String, required: true },
    role: { type: String, default: 'admin' },
  },
  {
    collection: 'users',
    timestamps: { createdAt: 'created_at', updatedAt: false },
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export const User = mongoose.model<IUser>('User', userSchema, 'users');
export default User;
