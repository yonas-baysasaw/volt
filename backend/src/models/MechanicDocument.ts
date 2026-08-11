import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IMechanicDocument {
  _id: string;
  mechanicId: string;
  name: string;
  url: string;
  verified: boolean;
  uploadedAt: Date;
}

const mechanicDocumentSchema = new Schema<IMechanicDocument>(
  {
    ...idField,
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    verified: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

mechanicDocumentSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });

finalize(mechanicDocumentSchema);

export const MechanicDocument = model<IMechanicDocument>('MechanicDocument', mechanicDocumentSchema);
export default MechanicDocument;
