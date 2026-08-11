import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IAdminLog {
  _id: string;
  adminId: string;
  action: string;
  entity?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
}

const adminLogSchema = new Schema<IAdminLog>(
  {
    ...idField,
    adminId: { type: String, ref: 'User', required: true },
    action: { type: String, required: true },
    entity: { type: String, default: null },
    entityId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

adminLogSchema.index({ adminId: 1, createdAt: 1 });

finalize(adminLogSchema);

export const AdminLog = model<IAdminLog>('AdminLog', adminLogSchema);
export default AdminLog;
