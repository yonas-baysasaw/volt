import { Request, Response } from 'express';
import { RequestModel, Assignment, OTPVerification, User, Mechanic, Chat } from '../models';
import { AppError } from '../middleware/errorHandler';
import { updateJobStatusSchema } from '../utils/validation';
import { deductCoinsForJob } from './wallet.controller';
import { emitRequestStatusUpdate } from '../socket/index';
import { notifyUser } from './notification.controller';
import { sendOtpSms } from '../services/sms.service';
import { generateOtpCode } from '../utils/auth';
import { env } from '../config/env';
import { withTransaction } from '../utils/transaction';
import { maybePayReferralReward } from '../services/referral.service';
import { generateInvoicePdf, generateInspectionReportPdf } from '../services/pdf.service';

// ---------------------------------------------------------------
// LIST JOB OFFERS FOR THE LOGGED-IN MECHANIC
// ---------------------------------------------------------------
export async function listMyOffers(req: Request, res: Response) {
  const { mechanicId } = req.user!;
  const requests = await RequestModel.find({ mechanicId, status: 'ASSIGNED' })
    .populate('service')
    .populate('vehicle')
    .populate('customer', 'name phone')
    .sort({ createdAt: -1 });
  res.json(requests);
}

export async function listMyJobs(req: Request, res: Response) {
  const { mechanicId } = req.user!;
  const requests = await RequestModel.find({
    mechanicId,
    status: { $nin: ['SEARCHING', 'ASSIGNED', 'CANCELLED'] },
  })
    .populate('service')
    .populate('vehicle')
    .populate('customer', 'name phone')
    .sort({ createdAt: -1 });
  res.json(requests);
}

// ---------------------------------------------------------------
// ACCEPT A JOB OFFER — deducts Volt Coins atomically with the status change
// ---------------------------------------------------------------
export async function acceptJob(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = req.user!;
  if (!mechanicId) throw new AppError('Mechanic profile required', 403);

  const request = await RequestModel.findById(id).populate('service');
  if (!request) throw new AppError('Request not found', 404);
  if (request.mechanicId !== mechanicId) throw new AppError('This job was not offered to you', 403);
  if (request.status !== 'ASSIGNED') throw new AppError('This job is no longer available', 400);

  const service = (request as any).service;

  // Deduct coins first — throws AppError(402) if balance is insufficient,
  // which surfaces the "insufficient coins" warning the spec requires.
  await deductCoinsForJob(mechanicId, service.coinCost, `Accepted job: ${service.name}`);

  await Assignment.updateMany({ requestId: id, mechanicId }, { status: 'ACCEPTED', respondedAt: new Date() });

  request.status = 'ACCEPTED';
  await request.save();

  // Create the chat channel for this job now that both parties are connected
  await Chat.create({ requestId: id, customerId: request.customerId, mechanicId });

  emitRequestStatusUpdate(id, 'ACCEPTED');
  await notifyUser(request.customerId, 'REQUEST_UPDATE', 'Mechanic assigned', 'A mechanic has accepted your request.', {
    requestId: id,
  });

  res.json(request);
}

// ---------------------------------------------------------------
// REJECT A JOB OFFER
// ---------------------------------------------------------------
export async function rejectJob(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = req.user!;

  const request = await RequestModel.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  if (request.mechanicId !== mechanicId) throw new AppError('This job was not offered to you', 403);

  await Assignment.updateMany({ requestId: id, mechanicId }, { status: 'REJECTED', respondedAt: new Date() });

  // Put it back into the Admin queue for reassignment
  request.status = 'SEARCHING';
  request.mechanicId = null;
  await request.save();

  emitRequestStatusUpdate(id, 'SEARCHING');
  res.json(request);
}

// ---------------------------------------------------------------
// UPDATE JOB PROGRESS: ON_THE_WAY -> ARRIVED -> INSPECTION_STARTED -> INSPECTION_COMPLETED
// ---------------------------------------------------------------
const STATUS_ORDER = ['ACCEPTED', 'ON_THE_WAY', 'ARRIVED', 'INSPECTION_STARTED', 'INSPECTION_COMPLETED'];

export async function updateJobStatus(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = req.user!;
  const { status } = updateJobStatusSchema.parse(req.body);

  const request = await RequestModel.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  if (request.mechanicId !== mechanicId) throw new AppError('You are not assigned to this request', 403);

  const currentIdx = STATUS_ORDER.indexOf(request.status);
  const nextIdx = STATUS_ORDER.indexOf(status);
  if (nextIdx === -1 || nextIdx !== currentIdx + 1) {
    throw new AppError(`Cannot move from ${request.status} to ${status}`, 400);
  }

  request.status = status;
  await request.save();
  emitRequestStatusUpdate(id, status);
  await notifyUser(request.customerId, 'REQUEST_UPDATE', 'Status update', `Your request is now: ${status.replace(/_/g, ' ')}`, {
    requestId: id,
  });

  // Once inspection/work is complete, immediately trigger the completion OTP
  if (status === 'INSPECTION_COMPLETED') {
    await triggerCompletionOtp(request.customerId, id);
    request.status = 'WAITING_OTP';
    await request.save();
    emitRequestStatusUpdate(id, 'WAITING_OTP');
  }

  res.json(request);
}

async function triggerCompletionOtp(customerId: string, requestId: string) {
  const customer = await User.findById(customerId);
  if (!customer) throw new AppError('Customer not found', 404);

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRY_MINUTES * 60 * 1000);

  await OTPVerification.create({ userId: customerId, requestId, purpose: 'JOB_COMPLETION', code, expiresAt });

  await sendOtpSms(customer.phone, code);
}

// ---------------------------------------------------------------
// MECHANIC ENTERS THE CUSTOMER'S OTP TO COMPLETE THE JOB
// ---------------------------------------------------------------
export async function completeJobWithOtp(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = req.user!;
  const { code } = req.body as { code: string };

  const request = await RequestModel.findById(id).populate('service');
  if (!request) throw new AppError('Request not found', 404);
  if (request.mechanicId !== mechanicId) throw new AppError('You are not assigned to this request', 403);
  if (request.status !== 'WAITING_OTP') throw new AppError('This job is not awaiting OTP completion', 400);

  const otp = await OTPVerification.findOne({ requestId: id, purpose: 'JOB_COMPLETION', verified: false }).sort({
    createdAt: -1,
  });
  if (!otp) throw new AppError('No pending completion code found', 400);
  if (otp.expiresAt < new Date()) throw new AppError('Completion code has expired', 400);
  if (otp.attempts >= env.OTP_MAX_ATTEMPTS) throw new AppError('Too many incorrect attempts', 429);

  if (otp.code !== code) {
    otp.attempts += 1;
    await otp.save();
    throw new AppError('Incorrect completion code', 400);
  }

  await withTransaction(async (session) => {
    request.status = 'COMPLETED';
    request.completedAt = new Date();
    await request.save({ session });

    otp.verified = true;
    await otp.save({ session });

    await Mechanic.updateOne({ _id: mechanicId }, { $inc: { totalJobsCompleted: 1 } }, { session });
  });

  emitRequestStatusUpdate(id, 'COMPLETED');
  await notifyUser(request.customerId, 'REQUEST_UPDATE', 'Job completed', 'Your service has been completed. Please leave a review!', {
    requestId: id,
  });

  // Fire-and-forget follow-up work: referral payout + invoice generation.
  // Neither should block the response or fail the completion if they error.
  maybePayReferralReward(request.customerId).catch((e) => console.error('Referral payout failed:', e));
  generateInvoicePdf(id).catch((e) => console.error('Invoice generation failed:', e));

  res.json(request);
}

// ---------------------------------------------------------------
// SUBMIT INSPECTION FINDINGS -> GENERATES A DOWNLOADABLE PDF REPORT
// ---------------------------------------------------------------
export async function submitInspectionReport(req: Request, res: Response) {
  const { id } = req.params;
  const { mechanicId } = req.user!;
  const { findings } = req.body as { findings: string };

  const request = await RequestModel.findById(id);
  if (!request) throw new AppError('Request not found', 404);
  if (request.mechanicId !== mechanicId) throw new AppError('You are not assigned to this request', 403);
  if (!findings || findings.trim().length < 5) throw new AppError('Findings text is required', 400);

  const url = await generateInspectionReportPdf(id, findings);
  if (!url) throw new AppError('PDF storage is not configured on this server yet', 503);

  res.status(201).json({ reportUrl: url });
}

// ---------------------------------------------------------------
// TOGGLE ONLINE / OFFLINE AVAILABILITY
// ---------------------------------------------------------------
export async function setAvailability(req: Request, res: Response) {
  const { mechanicId } = req.user!;
  const { availability } = req.body as { availability: 'ONLINE' | 'OFFLINE' | 'BUSY' };

  const updated = await Mechanic.findByIdAndUpdate(mechanicId, { availability }, { new: true });
  if (!updated) throw new AppError('Mechanic not found', 404);
  res.json(updated);
}

// ---------------------------------------------------------------
// UPDATE MECHANIC GPS LOCATION (also called via socket for live tracking)
// ---------------------------------------------------------------
export async function updateLocation(req: Request, res: Response) {
  const { mechanicId } = req.user!;
  const { latitude, longitude } = req.body as { latitude: number; longitude: number };

  const updated = await Mechanic.findByIdAndUpdate(mechanicId, { latitude, longitude }, { new: true });
  if (!updated) throw new AppError('Mechanic not found', 404);
  res.json(updated);
}
