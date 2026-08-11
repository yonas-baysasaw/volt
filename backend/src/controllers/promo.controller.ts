import { Request, Response } from 'express';
import { PromoCode, PromoCodeRedemption, Wallet, CoinTransaction } from '../models';
import { AppError } from '../middleware/errorHandler';
import { withTransaction } from '../utils/transaction';

/**
 * Validates a promo code for the current user without redeeming it —
 * used by the frontend to show the discount before checkout.
 */
export async function validatePromoCode(req: Request, res: Response) {
  const { userId } = req.user!;
  const { code } = req.params;

  const promo = await findRedeemablePromo(code, userId);
  res.json(promo);
}

async function findRedeemablePromo(code: string, userId: string) {
  const promo = await PromoCode.findOne({ code: code.toUpperCase() });
  if (!promo || !promo.isActive) throw new AppError('Invalid promo code', 404);
  if (promo.expiresAt && promo.expiresAt < new Date()) throw new AppError('This promo code has expired', 400);
  if (promo.maxUses !== null && promo.maxUses !== undefined && promo.usedCount >= promo.maxUses) {
    throw new AppError('This promo code has reached its usage limit', 400);
  }

  const alreadyUsed = await PromoCodeRedemption.findOne({ promoCodeId: promo.id, userId });
  if (alreadyUsed) throw new AppError('You have already used this promo code', 409);

  return promo;
}

/**
 * Redeems a promo code, crediting bonus Volt Coins directly to the caller's
 * wallet (mechanic) — used for coin-package discounts/bonuses.
 */
export async function redeemPromoCode(req: Request, res: Response) {
  const { userId, mechanicId } = req.user!;
  const { code } = req.body as { code: string };

  const promo = await findRedeemablePromo(code, userId);
  if (!promo.discountCoins) throw new AppError('This promo code does not apply to coin balances', 400);
  if (!mechanicId) throw new AppError('Only mechanics can redeem coin promo codes', 403);

  const wallet = await Wallet.findOne({ mechanicId });
  if (!wallet) throw new AppError('Wallet not found', 404);

  const newBalance = await withTransaction(async (session) => {
    wallet.coinBalance += promo.discountCoins!;
    await wallet.save({ session });

    await PromoCode.updateOne({ _id: promo.id }, { $inc: { usedCount: 1 } }, { session });
    await PromoCodeRedemption.create([{ promoCodeId: promo.id, userId }], { session });

    return wallet.coinBalance;
  });

  await CoinTransaction.create({
    walletId: wallet.id,
    type: 'BONUS',
    amount: promo.discountCoins,
    balanceAfter: newBalance,
    description: `Promo code redeemed: ${promo.code}`,
  });

  res.json({ message: `${promo.discountCoins} bonus coins added`, coinBalance: newBalance });
}

// ---------------------------------------------------------------
// ADMIN: manage promo codes
// ---------------------------------------------------------------
export async function createPromoCode(req: Request, res: Response) {
  const { code, description, discountCoins, discountBirr, maxUses, expiresAt } = req.body;
  const promo = await PromoCode.create({
    code: code.toUpperCase(),
    description,
    discountCoins,
    discountBirr,
    maxUses,
    expiresAt: expiresAt ? new Date(expiresAt) : undefined,
  });
  res.status(201).json(promo);
}

export async function listPromoCodes(_req: Request, res: Response) {
  const promos = await PromoCode.find().sort({ createdAt: -1 });
  res.json(promos);
}

export async function togglePromoCode(req: Request, res: Response) {
  const { id } = req.params;
  const { isActive } = req.body as { isActive: boolean };
  const promo = await PromoCode.findByIdAndUpdate(id, { isActive }, { new: true });
  if (!promo) throw new AppError('Promo code not found', 404);
  res.json(promo);
}
