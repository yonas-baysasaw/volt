import { z } from 'zod';

export const phoneSchema = z
  .string()
  .regex(/^\+?251\d{9}$|^0\d{9}$/, 'Enter a valid Ethiopian phone number (e.g. 0912345678 or +251912345678)');

export const customerRegisterSchema = z.object({
  name: z.string().min(2).max(100),
  phone: phoneSchema,
  email: z.string().email().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  profilePictureUrl: z.string().url().optional(),
  location: z
    .object({
      address: z.string(),
      latitude: z.number(),
      longitude: z.number(),
    })
    .optional(),
});

export const mechanicRegisterSchema = z.object({
  name: z.string().min(2).max(100),
  phone: phoneSchema,
  email: z.string().email().optional(),
  password: z.string().min(8),
  nationalId: z.string().min(3),
  drivingLicenseUrl: z.string().url().optional(),
  businessLicenseUrl: z.string().url(),
  yearsExperience: z.number().int().min(0).max(60),
  certificateUrls: z.array(z.string().url()).optional().default([]),
  garageAddress: z.string().min(3),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  profilePictureUrl: z.string().url().optional(),
  specializations: z
    .array(
      z.enum([
        'INSPECTION',
        'REPAIR',
        'BATTERY_DIAGNOSIS',
        'CHARGING_ISSUE',
        'HOME_CHARGER_INSTALLATION',
        'MAINTENANCE',
        'EMERGENCY',
        'OTHER',
      ])
    )
    .min(1, 'Select at least one specialization'),
});

export const loginSchema = z.object({
  phone: z.union([phoneSchema, z.string().email()]),
  password: z.string().min(1),
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().length(6),
  purpose: z.enum(['SIGNUP_VERIFICATION', 'JOB_COMPLETION', 'PASSWORD_RESET', 'LOGIN_2FA']),
  requestId: z.string().uuid().optional(),
});

export const evTypeEnum = z.enum([
  'TESLA',
  'BYD',
  'HYUNDAI',
  'TOYOTA',
  'NETA',
  'CHANGAN',
  'DONGFENG',
  'OTHER',
]);

export const createRequestSchema = z.object({
  evMake: evTypeEnum,
  evModel: z.string().optional(),
  evYear: z.number().int().min(1990).max(2100).optional(),
  serviceCategory: z.enum([
    'INSPECTION',
    'REPAIR',
    'BATTERY_DIAGNOSIS',
    'CHARGING_ISSUE',
    'HOME_CHARGER_INSTALLATION',
    'MAINTENANCE',
    'EMERGENCY',
    'OTHER',
  ]),
  budgetRange: z.enum(['LOW', 'MEDIUM', 'PREMIUM']),
  description: z.string().max(2000).optional(),
  photoUrls: z.array(z.string().url()).max(10).optional().default([]),
  videoUrls: z.array(z.string().url()).max(5).optional().default([]),
  address: z.string().min(3),
  latitude: z.number(),
  longitude: z.number(),
});

export const assignMechanicSchema = z.object({
  mechanicId: z.string().uuid(),
});

export const updateJobStatusSchema = z.object({
  status: z.enum([
    'ON_THE_WAY',
    'ARRIVED',
    'INSPECTION_STARTED',
    'INSPECTION_COMPLETED',
  ]),
});

export const submitReviewSchema = z.object({
  qualityRating: z.number().int().min(1).max(5),
  speedRating: z.number().int().min(1).max(5),
  professionalismRating: z.number().int().min(1).max(5),
  communicationRating: z.number().int().min(1).max(5),
  overallRating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;
export type MechanicRegisterInput = z.infer<typeof mechanicRegisterSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
