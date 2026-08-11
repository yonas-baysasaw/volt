export type ServiceCategory =
  | 'INSPECTION'
  | 'REPAIR'
  | 'BATTERY_DIAGNOSIS'
  | 'CHARGING_ISSUE'
  | 'HOME_CHARGER_INSTALLATION'
  | 'MAINTENANCE'
  | 'EMERGENCY'
  | 'OTHER';

export type BudgetRange = 'LOW' | 'MEDIUM' | 'PREMIUM';

export type RequestStatus =
  | 'SEARCHING'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'ON_THE_WAY'
  | 'ARRIVED'
  | 'INSPECTION_STARTED'
  | 'INSPECTION_COMPLETED'
  | 'WAITING_OTP'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED';

export const NEXT_STATUS: Partial<Record<RequestStatus, { next: RequestStatus; label: string }>> = {
  ACCEPTED: { next: 'ON_THE_WAY', label: "I'm on the way" },
  ON_THE_WAY: { next: 'ARRIVED', label: "I've arrived" },
  ARRIVED: { next: 'INSPECTION_STARTED', label: 'Start inspection' },
  INSPECTION_STARTED: { next: 'INSPECTION_COMPLETED', label: 'Mark inspection complete' },
};

export const STATUS_LABELS: Record<RequestStatus, string> = {
  SEARCHING: 'Finding a mechanic',
  ASSIGNED: 'Awaiting your response',
  ACCEPTED: 'Accepted',
  ON_THE_WAY: 'On the way',
  ARRIVED: 'Arrived',
  INSPECTION_STARTED: 'Inspection in progress',
  INSPECTION_COMPLETED: 'Inspection complete',
  WAITING_OTP: 'Awaiting completion code',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
};

export interface Service {
  id: string;
  category: ServiceCategory;
  name: string;
  coinCost: number;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string | null;
  year: number | null;
}

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  profilePictureUrl: string | null;
}

export interface JobRequest {
  id: string;
  status: RequestStatus;
  budgetRange: BudgetRange;
  description: string | null;
  photoUrls: string[];
  address: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  completedAt: string | null;
  service: Service;
  vehicle: Vehicle | null;
  customer: CustomerSummary;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: 'CUSTOMER' | 'MECHANIC' | 'ADMIN';
  profilePictureUrl: string | null;
  mechanicId?: string;
  approvalStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
}

export interface Wallet {
  id: string;
  coinBalance: number;
  transactions: CoinTransaction[];
}

export interface CoinTransaction {
  id: string;
  type: 'PURCHASE' | 'DEDUCTION' | 'REFUND' | 'BONUS' | 'REFERRAL';
  amount: number;
  balanceAfter: number;
  description: string | null;
  createdAt: string;
}

export interface CoinPackage {
  id: string;
  birrPrice: number;
  coins: number;
  label: string | null;
}
