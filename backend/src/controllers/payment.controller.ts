import { Request, Response } from 'express';
import { Payment, Wallet, CoinTransaction, PromoCode, PromoCodeRedemption } from '../models';
import { AppError } from '../middleware/errorHandler';
import { withTransaction } from '../utils/transaction';

/**
 * Generic webhook handler pattern for Telebirr / CBE Birr / Awash / Dashen /
 * Chapa / SantimPay. Each provider posts (reference, status, providerTxnId).
 * Verify the provider's signature here in production before trusting the body.
 */
export async function paymentWebhook(req: Request, res: Response) {
  const { reference, status, providerTxnId } = req.body as {
    reference: string;
    status: 'SUCCESS' | 'FAILED';
    providerTxnId?: string;
  };

  const payment = await Payment.findOne({ reference })
    .populate('coinPackage')
    .populate('promoCode')
    .populate({ path: 'wallet', populate: { path: 'mechanic', select: 'userId' } });
  if (!payment) throw new AppError('Unknown payment reference', 404);
  if (payment.status !== 'PENDING') {
    return res.json({ message: 'Payment already processed' }); // idempotent
  }

  const paymentObj = payment.toObject() as any;

  if (status === 'SUCCESS' && paymentObj.coinPackage) {
    const totalCoins = paymentObj.coinPackage.coins + (paymentObj.promoCode?.discountCoins ?? 0);
    // Coin purchases are mechanic-only today, so resolve the redeeming user
    // through the wallet's mechanic relation rather than wallet.userId.
    const redeemerId = paymentObj.wallet.userId ?? paymentObj.wallet.mechanic?.userId;

    await withTransaction(async (session) => {
      const wallet = await Wallet.findById(payment.walletId).session(session ?? null);
      if (!wallet) throw new AppError('Wallet not found', 404);
      wallet.coinBalance += totalCoins;
      await wallet.save({ session });

      payment.status = 'SUCCESS';
      payment.providerTxnId = providerTxnId;
      await payment.save({ session });

      await CoinTransaction.create(
        [
          {
            walletId: wallet.id,
            type: 'PURCHASE',
            amount: totalCoins,
            balanceAfter: wallet.coinBalance,
            paymentId: payment.id,
            description: paymentObj.promoCode
              ? `Purchased ${paymentObj.coinPackage.coins} coins (+${paymentObj.promoCode.discountCoins ?? 0} bonus via ${paymentObj.promoCode.code}) via ${payment.provider}`
              : `Purchased ${paymentObj.coinPackage.coins} coins via ${payment.provider}`,
          },
        ],
        { session }
      );

      // Finalize the promo redemption now that payment actually succeeded —
      // avoids burning a one-per-user code on an abandoned checkout.
      if (paymentObj.promoCode && redeemerId) {
        await PromoCode.updateOne({ _id: paymentObj.promoCode.id }, { $inc: { usedCount: 1 } }, { session });
        await PromoCodeRedemption.create(
          [{ promoCodeId: paymentObj.promoCode.id, userId: redeemerId }],
          { session }
        );
      }
    });
  } else {
    payment.status = 'FAILED';
    payment.providerTxnId = providerTxnId;
    await payment.save();
  }

  res.json({ message: 'Webhook processed' });
}
