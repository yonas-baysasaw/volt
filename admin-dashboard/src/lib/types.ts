export interface DashboardSummary {
  todayRequests: number;
  completedJobs: number;
  cancelledJobs: number;
  onlineMechanics: number;
  totalCustomers: number;
  totalCoinRevenueBirr: number;
}

export interface SearchingRequest {
  id: string;
  address: string;
  latitude: number;
  longitude: number;
  budgetRange: string;
  createdAt: string;
  service: { id: string; name: string; category: string; coinCost: number };
  vehicle: { make: string; model: string | null } | null;
  customer: { id: string; name: string; phone: string };
}

export interface NearbyMechanic {
  id: string;
  distanceKm: number;
  averageRating: number;
  totalJobsCompleted: number;
  yearsExperience: number;
  hasSufficientCoins: boolean;
  garageAddress: string;
  user: { name: string; phone: string; profilePictureUrl: string | null };
  wallet: { coinBalance: number } | null;
}

export interface PendingMechanic {
  id: string;
  nationalId: string;
  businessLicenseUrl: string;
  yearsExperience: number;
  garageAddress: string;
  specializations: string[];
  createdAt: string;
  user: { name: string; phone: string; email: string | null; createdAt: string };
}

export interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  discountCoins: number | null;
  discountBirr: number | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  isActive: boolean;
}
