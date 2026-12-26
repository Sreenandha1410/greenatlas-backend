import mongoose, { Schema, Document } from 'mongoose';
export type BoardType = 'individual' | 'group';
export type BoardStatus = 'Need to Fix' | 'Board Fixed' | 'Requires Maintenance';
export interface ITreeBoard extends Document<number> {
  _id: number; id: number; board_id: string; primary_tree_id: string; board_type: BoardType; status: BoardStatus;
  group_tree_ids: string[]; group_count: number; location_description: string | null; area: string | null;
  installed_date: Date | null; last_checked: Date | null; installed_by: string | null;
  notes: string | null; created_at: Date; updated_at: Date;
}
const treeBoardSchema = new Schema<ITreeBoard>({
  _id: { type: Schema.Types.Int32 as any, required: true },
  id: { type: Schema.Types.Int32 as any, required: true, unique: true },
  board_id: { type: String, required: true, unique: true },
  primary_tree_id: { type: String, required: true, index: true },
  board_type: { type: String, enum: ['individual', 'group'], default: 'individual', index: true },
  status: { type: String, enum: ['Need to Fix', 'Board Fixed', 'Requires Maintenance'], default: 'Need to Fix', index: true },
  group_tree_ids: { type: [String], default: [] }, group_count: { type: Number, default: 1, min: 1 },
  location_description: { type: String, default: null }, area: { type: String, default: null, index: true },
  installed_date: { type: Date, default: null }, last_checked: { type: Date, default: null },
  installed_by: { type: String, default: null }, notes: { type: String, default: null },
}, { collection: 'tree_boards', timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }, versionKey: false });
export const TreeBoard = mongoose.model<ITreeBoard>('TreeBoard', treeBoardSchema, 'tree_boards');
export default TreeBoard;
