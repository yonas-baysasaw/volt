import { Request, Response } from 'express';
import { RequestModel, Review, Mechanic } from '../models';
import { AppError } from '../middleware/errorHandler';
import { submitReviewSchema } from '../utils/validation';

export async function submitReview(req: Request, res: Response) {
  const { id } = req.params; // requestId
  const { userId } = req.user!;
  const input = submitReviewSchema.parse(req.body);

  const request = await RequestModel.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  if (request.customerId !== userId) throw new AppError('You do not own this request', 403);
  if (request.status !== 'COMPLETED') throw new AppError('You can only review completed jobs', 400);
  if (!request.mechanicId) throw new AppError('No mechanic associated with this request', 400);

  const existing = await Review.findOne({ requestId: id });
  if (existing) throw new AppError('You have already reviewed this job', 409);

  const review = await Review.create({
    requestId: id,
    authorId: userId,
    mechanicId: request.mechanicId,
    ...input,
  });

  // Recalculate the mechanic's running average rating
  const [agg] = await Review.aggregate([
    { $match: { mechanicId: request.mechanicId } },
    { $group: { _id: '$mechanicId', avgRating: { $avg: '$overallRating' }, count: { $sum: 1 } } },
  ]);

  await Mechanic.findByIdAndUpdate(request.mechanicId, {
    averageRating: agg?.avgRating ?? input.overallRating,
    totalRatings: agg?.count ?? 1,
  });

  res.status(201).json(review);
}

export async function listMechanicReviews(req: Request, res: Response) {
  const { mechanicId } = req.params;
  const reviews = await Review.find({ mechanicId })
    .populate('author', 'name profilePictureUrl')
    .sort({ createdAt: -1 });
  res.json(reviews);
}
