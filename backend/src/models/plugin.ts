import { Schema, SchemaOptions } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

/**
 * Every model uses a UUID string as its primary key (instead of Mongo's
 * default ObjectId) so IDs behave exactly like the old Prisma `String @id
 * @default(uuid())` columns — same format, same equality semantics, and
 * no ObjectId <-> string juggling anywhere in the controllers.
 */
export const idField = {
  _id: { type: String, default: () => uuidv4() },
};

export const baseOptions: SchemaOptions = {
  timestamps: false, // most models define their own createdAt/updatedAt to mirror Prisma exactly
  toJSON: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
  toObject: {
    virtuals: true,
    transform: (_doc: any, ret: any) => {
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
};

/** Attach the shared id/JSON behavior to a schema. Call after defining virtuals. */
export function finalize(schema: Schema) {
  (schema as any).set('toJSON', baseOptions.toJSON);
  (schema as any).set('toObject', baseOptions.toObject);
  return schema;
}
