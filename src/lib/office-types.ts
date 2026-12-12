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

export interface OfficeDB {
  users: OfficeUser[];
  members: Member[];
  stewardship: StewardshipEntry[];
  ssClasses: SabbathSchoolClass[];
  quarterly: QuarterlyReportData;
}

/** Least-privilege write matrix. admin/pastor: all; treasurer: tithes only;
 *  clerk: members/SS/returns; elder: SS (and read); member: read-only. */
export const WRITE_PERMISSIONS: Record<Role, { members: boolean; stewardship: boolean; ss: boolean; quarterly: boolean; users: boolean }> = {
  admin:     { members: true,  stewardship: true,  ss: true,  quarterly: true,  users: true },
  pastor:    { members: true,  stewardship: true,  ss: true,  quarterly: true,  users: false },
  clerk:     { members: true,  stewardship: false, ss: true,  quarterly: true,  users: false },
  treasurer: { members: false, stewardship: true,  ss: false, quarterly: false, users: false },
  elder:     { members: false, stewardship: false, ss: true,  quarterly: false, users: false },
  member:    { members: false, stewardship: false, ss: false, quarterly: false, users: false },
};
