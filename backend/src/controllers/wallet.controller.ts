import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { Wallet, CoinPackage, PromoCode, PromoCodeRedemption, Payment, CoinTransaction } from '../models';
import { AppError } from '../middleware/errorHandler';
import { withTransaction } from '../utils/transaction';

// ---------------------------------------------------------------
// GET MY WALLET (customer or mechanic, based on authenticated role)
// ---------------------------------------------------------------
export async function getMyWallet(req: Request, res: Response) {
  const { userId, mechanicId } = req.user!;

  const query = mechanicId ? { mechanicId } : { userId };
  const wallet = await Wallet.findOne(query).populate({
    path: 'transactions',
    options: { sort: { createdAt: -1 }, limit: 20 },
  });

  if (!wallet) throw new AppError('Wallet not found', 404);
  res.json(wallet);
}

// ---------------------------------------------------------------
// LIST AVAILABLE COIN PACKAGES
// ---------------------------------------------------------------
export async function listCoinPackages(_req: Request, res: Response) {
  const packages = await CoinPackage.find({ isActive: true }).sort({ birrPrice: 1 });
  res.json(packages);
}

// ---------------------------------------------------------------
// INITIATE COIN PURCHASE — creates a pending Payment + reference,
// to be confirmed by the provider's webhook (see payment.controller.ts)
// ---------------------------------------------------------------
export async function initiateCoinPurchase(req: Request, res: Response) {
  const { userId, mechanicId } = req.user!;
  if (!mechanicId) throw new AppError('Only mechanics purchase Volt Coins', 403);

  const { coinPackageId, provider, promoCode } = req.body as {
    coinPackageId: string;
    provider: string;
    promoCode?: string;
  };

  const pkg = await CoinPackage.findById(coinPackageId);
  if (!pkg || !pkg.isActive) throw new AppError('Invalid or inactive coin package', 400);

  const wallet = await Wallet.findOne({ mechanicId });
  if (!wallet) throw new AppError('Wallet not found', 404);

  let amountBirr = pkg.birrPrice;
  let promo: InstanceType<typeof PromoCode> | null = null;

  if (promoCode) {
    promo = await PromoCode.findOne({ code: promoCode.toUpperCase() });
    if (!promo || !promo.isActive) throw new AppError('Invalid promo code', 404);
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new AppError('This promo code has expired', 400);
    if (promo.maxUses !== null && promo.maxUses !== undefined && promo.usedCount >= promo.maxUses) {
      throw new AppError('This promo code has reached its usage limit', 400);
    }
    const alreadyUsed = await PromoCodeRedemption.findOne({ promoCodeId: promo.id, userId });
    if (alreadyUsed) throw new AppError('You have already used this promo code', 409);

    if (promo.discountBirr) {
      amountBirr = Math.max(0, amountBirr - promo.discountBirr);
    }
  }

  const reference = `VOLT-${uuidv4().slice(0, 8).toUpperCase()}`;

  const payment = await Payment.create({
    walletId: wallet.id,
    coinPackageId: pkg.id,
    promoCodeId: promo?.id,
    provider,
    amountBirr,
    status: 'PENDING',
    reference,
  });

  // In production: call the provider's checkout-session API here and
  // return their redirect/checkout URL alongside our reference.
  res.status(201).json({
    message: 'Payment initiated. Complete checkout with the provider, then the balance updates automatically via webhook.',
    reference: payment.reference,
    paymentId: payment.id,
    amountBirr: payment.amountBirr,
    coins: pkg.coins + (promo?.discountCoins ?? 0),
    promoApplied: promo ? promo.code : null,
  });
}

// ---------------------------------------------------------------
// Internal helper: deduct coins when a mechanic accepts a job.
// Called from the requests/assignments flow, not exposed directly.
// ---------------------------------------------------------------
export async function deductCoinsForJob(mechanicId: string, coinCost: number, description: string) {
  return withTransaction(async (session) => {
    const wallet = await Wallet.findOne({ mechanicId }).session(session ?? null);
    if (!wallet) throw new AppError('Wallet not found', 404);
    if (wallet.coinBalance < coinCost) {
      throw new AppError('Insufficient Volt Coin balance. Please recharge to accept this job.', 402);
    }

    const newBalance = wallet.coinBalance - coinCost;

    wallet.coinBalance = newBalance;
    await wallet.save({ session });

    await CoinTransaction.create(
      [
        {
          walletId: wallet.id,
          type: 'DEDUCTION',
          amount: -coinCost,
          balanceAfter: newBalance,
          description,
        },
      ],
      { session }
    );

    return newBalance;
  });
}
