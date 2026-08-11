import { Request, Response } from 'express';
import { User, Wallet, Mechanic, Location, OTPVerification } from '../models';
import { AppError } from '../middleware/errorHandler';
import {
  customerRegisterSchema,
  mechanicRegisterSchema,
  loginSchema,
  verifyOtpSchema,
} from '../utils/validation';
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  issueRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  generateOtpCode,
} from '../utils/auth';
import { sendOtpSms } from '../services/sms.service';
import { env } from '../config/env';
import { withTransaction } from '../utils/transaction';

// The refresh-token cookie is scoped to the "app" that requested it, not just
// the browser. Without this, testing the customer/mechanic/admin apps in the
// same browser would silently clobber each other's session — cookies aren't
// port-specific, and all three frontends talk to this same backend origin.
const ALLOWED_APPS = ['customer', 'mechanic', 'admin'] as const;
function refreshCookieName(req: Request): string {
  const app = req.headers['x-volt-app'];
  const safe = typeof app === 'string' && (ALLOWED_APPS as readonly string[]).includes(app) ? app : 'default';
  return `volt_refresh_token_${safe}`;
}
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'none' as const,
  maxAge: env.JWT_REFRESH_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
};

async function issueOtp(userId: string, phone: string, purpose: 'SIGNUP_VERIFICATION') {
  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + env.OTP_EXPIRY_MINUTES * 60 * 1000);

  await OTPVerification.create({ userId, purpose, code, expiresAt });

  await sendOtpSms(phone, code);
}

// ---------------------------------------------------------------
// CUSTOMER REGISTRATION
// ---------------------------------------------------------------
export async function registerCustomer(req: Request, res: Response) {
  const input = customerRegisterSchema.parse(req.body);

  const existing = await User.findOne({
    $or: [{ phone: input.phone }, ...(input.email ? [{ email: input.email }] : [])],
  });
  if (existing) throw new AppError('An account with this phone or email already exists', 409);

  const passwordHash = await hashPassword(input.password);

  const user = await withTransaction(async (session) => {
    const [created] = await User.create(
      [
        {
          role: 'CUSTOMER',
          name: input.name,
          phone: input.phone,
          email: input.email,
          passwordHash,
          profilePictureUrl: input.profilePictureUrl,
        },
      ],
      { session }
    );

    await Wallet.create([{ userId: created.id, coinBalance: 0 }], { session });

    if (input.location) {
      await Location.create(
        [
          {
            userId: created.id,
            address: input.location.address,
            latitude: input.location.latitude,
            longitude: input.location.longitude,
            isDefault: true,
            label: 'Home',
          },
        ],
        { session }
      );
    }

    return created;
  });

  await issueOtp(user.id, user.phone, 'SIGNUP_VERIFICATION');

  res.status(201).json({
    message: 'Account created. An OTP has been sent to your phone for verification.',
    userId: user.id,
  });
}

// ---------------------------------------------------------------
// MECHANIC REGISTRATION
// ---------------------------------------------------------------
export async function registerMechanic(req: Request, res: Response) {
  const input = mechanicRegisterSchema.parse(req.body);

  const existing = await User.findOne({
    $or: [{ phone: input.phone }, ...(input.email ? [{ email: input.email }] : [])],
  });
  if (existing) throw new AppError('An account with this phone or email already exists', 409);

  const passwordHash = await hashPassword(input.password);

  const { user, mechanicProfile } = await withTransaction(async (session) => {
    const [createdUser] = await User.create(
      [
        {
          role: 'MECHANIC',
          name: input.name,
          phone: input.phone,
          email: input.email,
          passwordHash,
          profilePictureUrl: input.profilePictureUrl,
        },
      ],
      { session }
    );

    const [createdMechanic] = await Mechanic.create(
      [
        {
          userId: createdUser.id,
          nationalId: input.nationalId,
          drivingLicenseUrl: input.drivingLicenseUrl,
          businessLicenseUrl: input.businessLicenseUrl,
          yearsExperience: input.yearsExperience,
          certificateUrls: input.certificateUrls,
          garageAddress: input.garageAddress,
          latitude: input.latitude,
          longitude: input.longitude,
          specializations: input.specializations,
          approvalStatus: 'PENDING',
        },
      ],
      { session }
    );

    await Wallet.create([{ mechanicId: createdMechanic.id, coinBalance: 0 }], { session });

    return { user: createdUser, mechanicProfile: createdMechanic };
  });

  await issueOtp(user.id, user.phone, 'SIGNUP_VERIFICATION');

  res.status(201).json({
    message:
      'Mechanic account created and pending Admin approval. An OTP has been sent to your phone for verification.',
    userId: user.id,
    mechanicId: mechanicProfile.id,
  });
}

// ---------------------------------------------------------------
// OTP VERIFICATION (signup)
// ---------------------------------------------------------------
export async function verifyOtp(req: Request, res: Response) {
  const input = verifyOtpSchema.parse(req.body);

  const user = await User.findOne({ phone: input.phone });
  if (!user) throw new AppError('User not found', 404);

  const otp = await OTPVerification.findOne({ userId: user.id, purpose: input.purpose, verified: false }).sort({
    createdAt: -1,
  });

  if (!otp) throw new AppError('No pending verification code found. Request a new one.', 400);
  if (otp.expiresAt < new Date()) throw new AppError('Verification code has expired', 400);
  if (otp.attempts >= env.OTP_MAX_ATTEMPTS) throw new AppError('Too many attempts. Request a new code.', 429);

  if (otp.code !== input.code) {
    otp.attempts += 1;
    await otp.save();
    throw new AppError('Incorrect verification code', 400);
  }

  await withTransaction(async (session) => {
    otp.verified = true;
    await otp.save({ session });

    user.isPhoneVerified = true;
    await user.save({ session });
  });

  res.json({ message: 'Phone number verified successfully' });
}

// ---------------------------------------------------------------
// LOGIN (shared by customer + mechanic; role determined server-side)
// ---------------------------------------------------------------
export async function login(req: Request, res: Response) {
  const input = loginSchema.parse(req.body);

  const user = await User.findOne({
    $or: [{ phone: input.phone }, { email: input.phone }],
  });
  if (!user) throw new AppError('Invalid phone number, email, or password', 401);

  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) throw new AppError('Invalid phone number or password', 401);

  if (!user.isActive) throw new AppError('This account has been deactivated. Contact support.', 403);

  const mechanicProfile = user.role === 'MECHANIC' ? await Mechanic.findOne({ userId: user.id }) : null;

  if (user.role === 'MECHANIC' && mechanicProfile?.approvalStatus === 'REJECTED') {
    throw new AppError('Your mechanic application was not approved. Contact support.', 403);
  }

  const accessToken = signAccessToken({
    userId: user.id,
    role: user.role,
    mechanicId: mechanicProfile?.id,
  });
  const refreshToken = await issueRefreshToken(user.id);

  res.cookie(refreshCookieName(req), refreshToken, cookieOptions);
  res.json({
    accessToken,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      profilePictureUrl: user.profilePictureUrl,
      mechanicId: mechanicProfile?.id,
      approvalStatus: mechanicProfile?.approvalStatus,
    },
  });
}

// ---------------------------------------------------------------
// REFRESH ACCESS TOKEN
// ---------------------------------------------------------------
export async function refresh(req: Request, res: Response) {
  const cookieName = refreshCookieName(req);
  const token = req.cookies?.[cookieName];
  if (!token) throw new AppError('No refresh token provided', 401);

  try {
    const { accessToken, refreshToken } = await rotateRefreshToken(token);
    res.cookie(cookieName, refreshToken, cookieOptions);
    res.json({ accessToken });
  } catch {
    res.clearCookie(cookieName);
    throw new AppError('Session expired. Please log in again.', 401);
  }
}

// ---------------------------------------------------------------
// LOGOUT
// ---------------------------------------------------------------
export async function logout(req: Request, res: Response) {
  const cookieName = refreshCookieName(req);
  const token = req.cookies?.[cookieName];
  if (token) await revokeRefreshToken(token);
  res.clearCookie(cookieName);
  res.json({ message: 'Logged out' });
}
