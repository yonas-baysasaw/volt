import { User, RequestModel } from '../models';
import { withTransaction } from '../utils/transaction';
import { notifyUser } from '../controllers/notification.controller';

const REFERRAL_LOYALTY_POINTS = 50; // awarded to the referrer
const REFERRED_WELCOME_POINTS = 20; // awarded to the new customer

/**
 * Call this after a request reaches COMPLETED. Rewards are only paid out
 * once per referred user, on their first completed job — this avoids
 * rewarding referrals for signups that never actually convert.
 */
export async function maybePayReferralReward(customerId: string) {
  const customer = await User.findById(customerId);
  if (!customer?.referredById) return;

  const completedJobsCount = await RequestModel.countDocuments({ customerId, status: 'COMPLETED' });
  if (completedJobsCount !== 1) return; // only fires on the first completion

  await withTransaction(async (session) => {
    await User.updateOne(
      { _id: customer.referredById },
      { $inc: { loyaltyPoints: REFERRAL_LOYALTY_POINTS } },
      { session }
    );
    await User.updateOne(
      { _id: customerId },
      { $inc: { loyaltyPoints: REFERRED_WELCOME_POINTS } },
      { session }
    );
  });

  await notifyUser(
    customer.referredById,
    'PROMO',
    'Referral reward earned',
    `You earned ${REFERRAL_LOYALTY_POINTS} loyalty points because someone you referred completed their first Volt service.`
  );
}
