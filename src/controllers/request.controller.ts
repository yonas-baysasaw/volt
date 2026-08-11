import { Request, Response } from 'express';
import { Service, Vehicle, RequestModel } from '../models';
import { AppError } from '../middleware/errorHandler';
import { createRequestSchema } from '../utils/validation';
import { emitRequestStatusUpdate } from '../socket/index';
import { notifyAdmins } from './notification.controller';

// ---------------------------------------------------------------
// STEP 1-6: CREATE A SERVICE REQUEST
// ---------------------------------------------------------------
export async function createRequest(req: Request, res: Response) {
  const { userId } = req.user!;
  const input = createRequestSchema.parse(req.body);

  const service = await Service.findOne({ category: input.serviceCategory });
  if (!service) throw new AppError('This service is currently unavailable', 400);
  if (service.isActive === false) throw new AppError('This service is currently unavailable', 400);

  // Attach (or create) a lightweight vehicle record for this request
  const vehicle = await Vehicle.create({
    ownerId: userId,
    make: input.evMake,
    model: input.evModel,
    year: input.evYear,
  });

  const request = await RequestModel.create({
    customerId: userId,
    vehicleId: vehicle.id,
    serviceId: service.id,
    budgetRange: input.budgetRange,
    description: input.description,
    photoUrls: input.photoUrls,
    videoUrls: input.videoUrls,
    address: input.address,
    latitude: input.latitude,
    longitude: input.longitude,
    status: 'SEARCHING',
  });
  await request.populate(['service', 'vehicle']);

  await notifyAdmins(
    'REQUEST_UPDATE',
    'New service request',
    `${service.name} requested near ${input.address}`,
    { requestId: request.id }
  );

  res.status(201).json(request);
}

// ---------------------------------------------------------------
// LIST MY REQUESTS (customer)
// ---------------------------------------------------------------
export async function listMyRequests(req: Request, res: Response) {
  const { userId } = req.user!;
  const requests = await RequestModel.find({ customerId: userId })
    .populate('service')
    .populate('vehicle')
    .populate({ path: 'mechanic', populate: { path: 'user' } })
    .sort({ createdAt: -1 });
  res.json(requests);
}

// ---------------------------------------------------------------
// GET A SINGLE REQUEST (customer, assigned mechanic, or admin)
// ---------------------------------------------------------------
export async function getRequest(req: Request, res: Response) {
  const { id } = req.params;
  const { userId, role, mechanicId } = req.user!;

  const request = await RequestModel.findById(id)
    .populate('service')
    .populate('vehicle')
    .populate('customer', 'name phone profilePictureUrl')
    .populate({ path: 'mechanic', populate: { path: 'user', select: 'name phone profilePictureUrl' } })
    .populate('assignments');
  if (!request) throw new AppError('Request not found', 404);

  const isOwner = request.customerId === userId;
  const isAssignedMechanic = request.mechanicId === mechanicId;
  if (role !== 'ADMIN' && !isOwner && !isAssignedMechanic) {
    throw new AppError('You do not have access to this request', 403);
  }

  res.json(request);
}

// ---------------------------------------------------------------
// CANCEL A REQUEST (customer, only while not yet completed)
// ---------------------------------------------------------------
export async function cancelRequest(req: Request, res: Response) {
  const { id } = req.params;
  const { userId } = req.user!;
  const { reason } = req.body as { reason?: string };

  const request = await RequestModel.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  if (request.customerId !== userId) throw new AppError('You do not own this request', 403);
  if (['COMPLETED', 'CANCELLED'].includes(request.status)) {
    throw new AppError('This request can no longer be cancelled', 400);
  }

  request.status = 'CANCELLED';
  request.cancelledReason = reason ?? null;
  await request.save();

  emitRequestStatusUpdate(id, 'CANCELLED');
  res.json(request);
}
