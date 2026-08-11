import { Request, Response } from 'express';
import { RequestModel, Mechanic, Assignment, User, Payment, AdminLog } from '../models';
import { AppError } from '../middleware/errorHandler';
import { assignMechanicSchema } from '../utils/validation';
import { distanceKm } from '../utils/geo';
import { emitJobOffer, emitRequestStatusUpdate } from '../socket/index';
import { notifyUser } from './notification.controller';
import { withTransaction } from '../utils/transaction';

// ---------------------------------------------------------------
// LIST REQUESTS AWAITING ASSIGNMENT (Admin queue)
// ---------------------------------------------------------------
export async function listSearchingRequests(_req: Request, res: Response) {
  const requests = await RequestModel.find({ status: 'SEARCHING' })
    .populate('service')
    .populate('vehicle')
    .populate('customer', 'name phone')
    .sort({ createdAt: 1 });
  res.json(requests);
}

// ---------------------------------------------------------------
// FIND NEARBY, APPROVED, AVAILABLE MECHANICS FOR A REQUEST
// (ranked by distance, then rating, then coin balance sufficiency)
// ---------------------------------------------------------------
export async function findNearbyMechanics(req: Request, res: Response) {
  const { id } = req.params;

  const request = await RequestModel.findById(id).populate('service');
  if (!request) throw new AppError('Request not found', 404);
  const service = (request as any).service;

  const candidates = await Mechanic.find({
    approvalStatus: 'APPROVED',
    availability: 'ONLINE',
    specializations: service.category,
    latitude: { $ne: null },
    longitude: { $ne: null },
  })
    .populate('user', 'name phone profilePictureUrl')
    .populate('wallet');

  const ranked = candidates
    .map((m) => {
      const mObj = m.toObject() as any;
      return {
        ...mObj,
        distanceKm: distanceKm(request.latitude, request.longitude, m.latitude!, m.longitude!),
        hasSufficientCoins: (mObj.wallet?.coinBalance ?? 0) >= service.coinCost,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm || b.averageRating - a.averageRating)
    .slice(0, 20);

  res.json(ranked);
}

// ---------------------------------------------------------------
// ADMIN ASSIGNS A SPECIFIC MECHANIC TO A REQUEST
// ---------------------------------------------------------------
export async function assignMechanic(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = assignMechanicSchema.parse(req.body);

  const request = await RequestModel.findById(id).populate('service');
  if (!request) throw new AppError('Request not found', 404);
  if (request.status !== 'SEARCHING') throw new AppError('This request is not awaiting assignment', 400);
  const service = (request as any).service;

  const mechanic = await Mechanic.findById(mechanicId).populate('wallet');
  if (!mechanic || mechanic.approvalStatus !== 'APPROVED') {
    throw new AppError('Mechanic is not approved', 400);
  }
  const mechanicObj = mechanic.toObject() as any;
  if ((mechanicObj.wallet?.coinBalance ?? 0) < service.coinCost) {
    throw new AppError('Mechanic has insufficient Volt Coin balance for this job', 402);
  }

  const distance =
    mechanic.latitude != null && mechanic.longitude != null
      ? distanceKm(request.latitude, request.longitude, mechanic.latitude, mechanic.longitude)
      : null;

  let assignment;
  await withTransaction(async (session) => {
    request.status = 'ASSIGNED';
    request.mechanicId = mechanicId;
    await request.save({ session });

    const created = await Assignment.create(
      [{ requestId: id, mechanicId, distanceKm: distance ?? undefined }],
      { session }
    );
    assignment = created[0];
  });

  emitJobOffer(mechanicId, request);
  emitRequestStatusUpdate(id, 'ASSIGNED', { mechanicId });
  await notifyUser(
    mechanic.userId,
    'REQUEST_UPDATE',
    'New job offer',
    `You have a new ${service.name} request nearby.`,
    { requestId: id }
  );

  res.json({ request, assignment });
}

// ---------------------------------------------------------------
// APPROVE / REJECT A MECHANIC APPLICATION
// ---------------------------------------------------------------
export async function listPendingMechanics(_req: Request, res: Response) {
  const mechanics = await Mechanic.find({ approvalStatus: 'PENDING' })
    .populate('user', 'name phone email createdAt')
    .sort({ createdAt: 1 });
  res.json(mechanics);
}

export async function reviewMechanicApplication(req: Request, res: Response) {
  const { id } = req.params;
  const { approve } = req.body as { approve: boolean };
  const adminId = req.user!.userId;

  const mechanic = await Mechanic.findById(id).populate('user');
  if (!mechanic) throw new AppError('Mechanic not found', 404);

  mechanic.approvalStatus = approve ? 'APPROVED' : 'REJECTED';
  mechanic.approvedAt = approve ? new Date() : null;
  mechanic.approvedById = approve ? adminId : null;
  await mechanic.save();

  await AdminLog.create({
    adminId,
    action: approve ? 'MECHANIC_APPROVED' : 'MECHANIC_REJECTED',
    entity: 'Mechanic',
    entityId: id,
  });

  await notifyUser(
    mechanic.userId,
    'SYSTEM',
    approve ? 'Application approved' : 'Application rejected',
    approve
      ? 'Your mechanic application has been approved. You can now purchase coins and accept jobs.'
      : 'Your mechanic application was not approved. Contact support for details.'
  );

  res.json(mechanic);
}

// ---------------------------------------------------------------
// CSV EXPORT — requests report
// ---------------------------------------------------------------
export async function exportRequestsCsv(req: Request, res: Response) {
  const { from, to, status } = req.query as { from?: string; to?: string; status?: string };

  const filter: Record<string, unknown> = {};
  if (from || to) {
    filter.createdAt = {
      ...(from && { $gte: new Date(from) }),
      ...(to && { $lte: new Date(to) }),
    };
  }
  if (status) filter.status = status;

  const requests = await RequestModel.find(filter)
    .populate('service')
    .populate('customer', 'name phone')
    .populate({ path: 'mechanic', populate: { path: 'user', select: 'name phone' } })
    .sort({ createdAt: -1 });

  const header = [
    'Request ID',
    'Created At',
    'Status',
    'Service',
    'Budget Range',
    'Customer Name',
    'Customer Phone',
    'Mechanic Name',
    'Mechanic Phone',
    'Address',
    'Completed At',
  ];

  const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const rows = requests.map((r) => {
    const ro = r.toObject() as any;
    return [
      ro.id,
      new Date(ro.createdAt).toISOString(),
      ro.status,
      ro.service.name,
      ro.budgetRange,
      ro.customer.name,
      ro.customer.phone,
      ro.mechanic?.user?.name ?? '',
      ro.mechanic?.user?.phone ?? '',
      ro.address,
      ro.completedAt ? new Date(ro.completedAt).toISOString() : '',
    ]
      .map((v) => escapeCsv(String(v)))
      .join(',');
  });

  const csv = [header.map(escapeCsv).join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="volt-requests-${Date.now()}.csv"`);
  res.send(csv);
}

// ---------------------------------------------------------------
// CSV EXPORT — coin/payment revenue report
// ---------------------------------------------------------------
export async function exportPaymentsCsv(req: Request, res: Response) {
  const { from, to, status } = req.query as { from?: string; to?: string; status?: string };

  const filter: Record<string, unknown> = {};
  if (from || to) {
    filter.createdAt = {
      ...(from && { $gte: new Date(from) }),
      ...(to && { $lte: new Date(to) }),
    };
  }
  if (status) filter.status = status;

  const payments = await Payment.find(filter)
    .populate('coinPackage')
    .populate({ path: 'wallet', populate: { path: 'mechanic', populate: { path: 'user', select: 'name phone' } } })
    .sort({ createdAt: -1 });

  const header = [
    'Payment ID',
    'Reference',
    'Created At',
    'Provider',
    'Status',
    'Amount (Birr)',
    'Coins',
    'Mechanic Name',
    'Mechanic Phone',
  ];

  const escapeCsv = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const rows = payments.map((p) => {
    const po = p.toObject() as any;
    return [
      po.id,
      po.reference,
      new Date(po.createdAt).toISOString(),
      po.provider,
      po.status,
      po.amountBirr,
      po.coinPackage?.coins ?? '',
      po.wallet?.mechanic?.user?.name ?? '',
      po.wallet?.mechanic?.user?.phone ?? '',
    ]
      .map((v) => escapeCsv(String(v)))
      .join(',');
  });

  const csv = [header.map(escapeCsv).join(','), ...rows].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="volt-payments-${Date.now()}.csv"`);
  res.send(csv);
}

export async function getDashboardSummary(_req: Request, res: Response) {
  const [todayRequests, completedJobs, cancelledJobs, onlineMechanics, totalCustomers, coinRevenueAgg] =
    await Promise.all([
      RequestModel.countDocuments({ createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } }),
      RequestModel.countDocuments({ status: 'COMPLETED' }),
      RequestModel.countDocuments({ status: 'CANCELLED' }),
      Mechanic.countDocuments({ availability: 'ONLINE' }),
      User.countDocuments({ role: 'CUSTOMER' }),
      Payment.aggregate([{ $match: { status: 'SUCCESS' } }, { $group: { _id: null, total: { $sum: '$amountBirr' } } }]),
    ]);

  res.json({
    todayRequests,
    completedJobs,
    cancelledJobs,
    onlineMechanics,
    totalCustomers,
    totalCoinRevenueBirr: coinRevenueAgg[0]?.total ?? 0,
  });
}
