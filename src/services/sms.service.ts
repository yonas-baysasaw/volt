import axios from 'axios';
import { env } from '../config/env';

/**
 * SMS gateway abstraction. Swap the implementation below for the real
 * Telebirr / Ethio Telecom SMS API or a provider like AfroMessage once
 * production credentials are available. Kept provider-agnostic so the
 * rest of the app never needs to change.
 */
export async function sendSms(phone: string, message: string): Promise<{ success: boolean; providerRef?: string }> {
  if (!env.SMS_API_URL || !env.SMS_API_KEY) {
    // No provider configured (local/dev) — log instead of sending.
    console.log(`[SMS:DEV] -> ${phone}: ${message}`);
    return { success: true, providerRef: 'dev-mode' };
  }

  try {
    const response = await axios.post(
      env.SMS_API_URL,
      { to: phone, message },
      { headers: { Authorization: `Bearer ${env.SMS_API_KEY}` } }
    );
    return { success: true, providerRef: response.data?.id };
  } catch (err) {
    console.error('SMS send failed:', err);
    return { success: false };
  }
}

export async function sendOtpSms(phone: string, code: string): Promise<{ success: boolean }> {
  const message = `Your Volt verification code is ${code}. It expires in ${env.OTP_EXPIRY_MINUTES} minutes. Do not share this code.`;
  const result = await sendSms(phone, message);
  return { success: result.success };
}
