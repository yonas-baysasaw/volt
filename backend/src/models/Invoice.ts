import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IInvoice {
  _id: string;
  requestId: string;
  pdfUrl?: string | null;
  totalBirr?: number | null;
  issuedAt: Date;
}

const invoiceSchema = new Schema<IInvoice>(
  {
    ...idField,
    requestId: { type: String, ref: 'Request', required: true, unique: true },
    pdfUrl: { type: String, default: null },
    totalBirr: { type: Number, default: null },
    issuedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

invoiceSchema.virtual('request', { ref: 'Request', localField: 'requestId', foreignField: '_id', justOne: true });

finalize(invoiceSchema);

export const Invoice = model<IInvoice>('Invoice', invoiceSchema);
export default Invoice;
