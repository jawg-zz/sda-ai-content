// Shared office data shapes (client + server safe; no Node imports).

export type Role = "admin" | "pastor" | "clerk" | "treasurer" | "elder" | "member";
export const ROLES: Role[] = ["admin", "pastor", "clerk", "treasurer", "elder", "member"];

export interface Member {
  id: string;
  membershipId: string;
  fullName: string;
  phone: string;
  email: string;
  baptismDate: string;
  status: "Active" | "Transferred" | "Candidate";
  district: string;
  ssUnit: string;
}

export interface StewardshipEntry {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  tithe: number;
  combinedOffering: number;
  localBudget: number;
  campMeeting: number;
  paymentMethod: "M-Pesa" | "Cash" | "Bank Transfer";
  receiptNumber: string;
}

export interface SabbathSchoolClass {
  id: string;
  name: string;
  category: "Children" | "Youth" | "Adult";
  targetAge: string;
  teacher: string;
  attendanceCount: number;
  dailyStudyCount: number;
  offeringAmount: number;
  notes?: string;
}

export interface QuarterlyReportData {
  quarter: string;
  year: number;
  startingMembership: number;
  additionsBaptism: number;
  additionsFaith: number;
  additionsLetter: number;
  deductionsDeath: number;
  deductionsLetter: number;
  deductionsMissing: number;
  endingMembership: number;
  reportedBy: string;
  preparedDate: string;
}

export interface OfficeUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  passwordHash: string;
  bootstrapDevFallback?: boolean;
  createdAt: string;
}

/** One Web Push subscription (browser endpoint + keys). `email` associates
 *  the subscription with a signed-in office user when subscribed while
 *  logged in; anonymous announcement subscriptions leave it unset. */
export interface PushSubscriptionRecord {
  endpoint: string;
  p256dh: string;
  auth: string;
  label?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

/** One entry in a Sabbath service run-sheet. `hymn` items cue a hymn by
 *  number; `scripture` items carry resolved verse text (via /api/bible) so
 *  the presenter can show a verse slide; `text` items are title slides /
 *  programme entries (welcome, offering, …). */
export interface ServiceOrderItem {
  id: string;
  kind: "hymn" | "scripture" | "text" | "countdown";
  title: string;
  hymnNumber?: number;
  /** Countdown items: length in minutes (fractional allowed). */
  minutes?: number;
  scriptureRef?: string;
  verseText?: string;
  verseRef?: string;
  notes?: string;
}

export interface ServiceOrder {
  id: string;
  title: string;
  sabbathDate: string;
  items: ServiceOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OfficeDB {
  users: OfficeUser[];
  members: Member[];
  stewardship: StewardshipEntry[];
  ssClasses: SabbathSchoolClass[];
  quarterly: QuarterlyReportData;
  // Web Push (added Phase 5). Optional in-memory defaults normalized on
  // read in store.ts so pre-existing DATA_DIR files migrate without loss.
  pushSubscriptions: PushSubscriptionRecord[];
  vapidKeys: VapidKeys | null;
  serviceOrders: ServiceOrder[];
}

/** Least-privilege write matrix. admin/pastor: all; treasurer: tithes only;
 *  clerk: members/SS/returns; elder: SS (and read); member: read-only. */
export const WRITE_PERMISSIONS: Record<Role, { members: boolean; stewardship: boolean; ss: boolean; quarterly: boolean; users: boolean; push: boolean; serviceOrders: boolean }> = {
  admin:     { members: true,  stewardship: true,  ss: true,  quarterly: true,  users: true,  push: true,  serviceOrders: true },
  pastor:    { members: true,  stewardship: true,  ss: true,  quarterly: true,  users: false, push: true,  serviceOrders: true },
  clerk:     { members: true,  stewardship: false, ss: true,  quarterly: true,  users: false, push: false, serviceOrders: true },
  treasurer: { members: false, stewardship: true,  ss: false, quarterly: false, users: false, push: false, serviceOrders: false },
  elder:     { members: false, stewardship: false, ss: true,  quarterly: false, users: false, push: false, serviceOrders: true },
  member:    { members: false, stewardship: false, ss: false, quarterly: false, users: false, push: false, serviceOrders: false },
};
