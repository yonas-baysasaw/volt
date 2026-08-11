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

export const REQUEST_STATUS_ORDER: RequestStatus[] = [
  'SEARCHING',
  'ASSIGNED',
  'ACCEPTED',
  'ON_THE_WAY',
  'ARRIVED',
  'INSPECTION_STARTED',
  'INSPECTION_COMPLETED',
  'WAITING_OTP',
  'COMPLETED',
];

export const STATUS_LABELS: Record<RequestStatus, string> = {
  SEARCHING: 'Finding a mechanic',
  ASSIGNED: 'Mechanic assigned',
  ACCEPTED: 'Mechanic on the job',
  ON_THE_WAY: 'On the way',
  ARRIVED: 'Arrived',
  INSPECTION_STARTED: 'Inspection started',
  INSPECTION_COMPLETED: 'Inspection completed',
  WAITING_OTP: 'Awaiting your code',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
};

export interface Service {
  id: string;
  category: ServiceCategory;
  name: string;
  description: string | null;
  coinCost: number;
  icon: string | null;
}

export interface Vehicle {
  id: string;
  make: string;
  model: string | null;
  year: number | null;
}

export interface MechanicUser {
  id: string;
  name: string;
  phone: string;
  profilePictureUrl: string | null;
}

export interface MechanicSummary {
  id: string;
  garageAddress: string;
  averageRating: number;
  totalRatings: number;
  totalJobsCompleted: number;
  yearsExperience: number;
  latitude: number | null;
  longitude: number | null;
  user: MechanicUser;
}

export interface ServiceRequest {
  id: string;
  status: RequestStatus;
  budgetRange: BudgetRange;
  description: string | null;
  photoUrls: string[];
  videoUrls: string[];
  address: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  completedAt: string | null;
  service: Service;
  vehicle: Vehicle | null;
  mechanic: MechanicSummary | null;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: 'CUSTOMER' | 'MECHANIC' | 'ADMIN';
  profilePictureUrl: string | null;
}

export const EV_MAKES = ['TESLA', 'BYD', 'HYUNDAI', 'TOYOTA', 'NETA', 'CHANGAN', 'DONGFENG', 'OTHER'] as const;

export const SERVICE_CATALOG: { category: ServiceCategory; name: string; blurb: string }[] = [
  { category: 'INSPECTION', name: 'Inspection', blurb: 'Pre-purchase or routine check' },
  { category: 'REPAIR', name: 'Repair', blurb: 'Motor, electrical & mechanical' },
  { category: 'BATTERY_DIAGNOSIS', name: 'Battery Diagnosis', blurb: 'Health & capacity check' },
  { category: 'CHARGING_ISSUE', name: 'Charging Issue', blurb: 'Fix charging faults' },
  { category: 'HOME_CHARGER_INSTALLATION', name: 'Home Charger', blurb: 'Install a home station' },
  { category: 'MAINTENANCE', name: 'Maintenance', blurb: 'Scheduled service' },
  { category: 'EMERGENCY', name: 'Emergency', blurb: 'Urgent roadside help' },
  { category: 'OTHER', name: 'Other', blurb: 'Something else EV-related' },
];
