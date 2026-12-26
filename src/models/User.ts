import mongoose, { Schema, Document } from 'mongoose';
export interface IUser extends Document<number> {
  _id: number; user_id: number; username: string; email: string; password_hash: string; role: string; created_at: Date;
}
const userSchema = new Schema<IUser>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  user_id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  username: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password_hash: { type: String, required: true, select: false },
  role: { type: String, default: 'user', trim: true },
}, { collection: 'users', timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false });
export const User = mongoose.model<IUser>('User', userSchema, 'users');
export default User;
