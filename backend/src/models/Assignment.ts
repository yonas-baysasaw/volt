import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IAssignment {
  _id: string;
  requestId: string;
  mechanicId: string;
  status: 'OFFERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CANCELLED';
  offeredAt: Date;
  respondedAt?: Date | null;
  distanceKm?: number | null;
}

const assignmentSchema = new Schema<IAssignment>(
  {
    ...idField,
    requestId: { type: String, ref: 'Request', required: true },
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    status: { type: String, enum: ['OFFERED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'], default: 'OFFERED' },
    offeredAt: { type: Date, default: Date.now },
    respondedAt: { type: Date, default: null },
    distanceKm: { type: Number, default: null },
  },
  { _id: false }
);

assignmentSchema.index({ requestId: 1 });
assignmentSchema.index({ mechanicId: 1 });

assignmentSchema.virtual('request', { ref: 'Request', localField: 'requestId', foreignField: '_id', justOne: true });
assignmentSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });

finalize(assignmentSchema);

export const Assignment = model<IAssignment>('Assignment', assignmentSchema);
export default Assignment;
