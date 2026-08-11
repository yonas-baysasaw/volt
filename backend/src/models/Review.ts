import { Schema, model } from 'mongoose';
import { idField, finalize } from './plugin';

export interface IReview {
  _id: string;
  requestId: string;
  authorId: string;
  mechanicId: string;
  qualityRating: number;
  speedRating: number;
  professionalismRating: number;
  communicationRating: number;
  overallRating: number;
  comment?: string | null;
  createdAt: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    ...idField,
    requestId: { type: String, ref: 'Request', required: true, unique: true },
    authorId: { type: String, ref: 'User', required: true },
    mechanicId: { type: String, ref: 'Mechanic', required: true },
    qualityRating: { type: Number, required: true },
    speedRating: { type: Number, required: true },
    professionalismRating: { type: Number, required: true },
    communicationRating: { type: Number, required: true },
    overallRating: { type: Number, required: true },
    comment: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

reviewSchema.virtual('request', { ref: 'Request', localField: 'requestId', foreignField: '_id', justOne: true });
reviewSchema.virtual('author', { ref: 'User', localField: 'authorId', foreignField: '_id', justOne: true });
reviewSchema.virtual('mechanic', { ref: 'Mechanic', localField: 'mechanicId', foreignField: '_id', justOne: true });

finalize(reviewSchema);

export const Review = model<IReview>('Review', reviewSchema);
export default Review;
