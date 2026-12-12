import "server-only";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { OfficeDB, QuarterlyReportData } from "./office-types";
import { hashPassword } from "./auth";

// Atomic JSON store under DATA_DIR.
// Why JSON (not SQLite): zero new native deps (node:22-alpine build stays
// `npm ci` only), single container / single writer, data volumes are tiny
// (hundreds of members/receipts). Writes go to a tmp file + rename, so a
// crash mid-write cannot corrupt the store. Swap for SQLite later if a
// second writer instance is ever introduced.

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "church-office.json");

const SEED_QUARTERLY: QuarterlyReportData = {
  quarter: "Q4 2026", year: 2026, startingMembership: 240,
  additionsBaptism: 14, additionsFaith: 3, additionsLetter: 5,
  deductionsDeath: 1, deductionsLetter: 4, deductionsMissing: 0,
  endingMembership: 257, reportedBy: "Elder David Ochieng (Church Clerk)", preparedDate: "2026-12-09",
};

export const DEV_ADMIN_EMAIL = "admin@sda.local";
export const DEV_ADMIN_PASSWORD = "admin12345-change-me";

function seedDB(): OfficeDB {
  const adminEmail = (process.env.CHURCH_ADMIN_EMAIL || "").trim().toLowerCase();
  const adminPassword = process.env.CHURCH_ADMIN_PASSWORD || "";
  const usingFallback = !adminEmail || !adminPassword;
  if (usingFallback) {
    console.warn(
      "[church-office] WARNING: CHURCH_ADMIN_EMAIL/CHURCH_ADMIN_PASSWORD not set — " +
      `bootstrapped DEV-ONLY admin ${DEV_ADMIN_EMAIL} / ${DEV_ADMIN_PASSWORD}. ` +
      "Set real env vars in Dokploy before use; anyone who reads this can log in as admin."
    );
  }
  return {
    users: [{
      id: randomUUID(),
      email: adminEmail || DEV_ADMIN_EMAIL,
      name: (process.env.CHURCH_ADMIN_NAME || "Church Admin").trim() || "Church Admin",
      role: "admin",
      passwordHash: hashPassword(adminPassword || DEV_ADMIN_PASSWORD),
      bootstrapDevFallback: usingFallback,
      createdAt: new Date().toISOString(),
    }],
    members: [
      { id: "mem-1", membershipId: "ACMS-KE-00421", fullName: "Elder David Ochieng", phone: "+254 712 345 678", email: "david.ochieng@adventist.ke", baptismDate: "2008-04-12", status: "Active", district: "Nairobi Central", ssUnit: "Adult Class 1" },
      { id: "mem-2", membershipId: "ACMS-KE-00422", fullName: "Sister Grace Wanjiku", phone: "+254 723 456 789", email: "grace.wanjiku@adventist.ke", baptismDate: "2015-08-22", status: "Active", district: "Upper Hill", ssUnit: "Adult Class 2" },
      { id: "mem-3", membershipId: "ACMS-KE-00423", fullName: "Deacon Samuel Kiprono", phone: "+254 734 567 890", email: "samuel.kiprono@gmail.com", baptismDate: "2012-11-03", status: "Active", district: "Nairobi Central", ssUnit: "Youth" },
      { id: "mem-4", membershipId: "ACMS-KE-00424", fullName: "Dr. Rachel Barasa", phone: "+254 745 678 901", email: "rachel.barasa@uonbi.ac.ke", baptismDate: "2019-03-16", status: "Active", district: "Westlands", ssUnit: "Adult Class 1" },
      { id: "mem-5", membershipId: "ACMS-KE-00425", fullName: "Brian Mwangi", phone: "+254 756 789 012", email: "bmwangi@techsda.org", baptismDate: "2023-12-09", status: "Candidate", district: "Parklands", ssUnit: "Earliteen" },
      { id: "mem-6", membershipId: "ACMS-KE-00426", fullName: "Eunice Kwamboka", phone: "+254 767 890 123", email: "ekwamboka@kisii.go.ke", baptismDate: "2017-06-24", status: "Transferred", district: "South Kenya", ssUnit: "Adult Class 2" },
    ],
    stewardship: [
      { id: "t-101", memberId: "mem-1", memberName: "Elder David Ochieng", date: "2026-12-05", tithe: 18500, combinedOffering: 4500, localBudget: 3000, campMeeting: 2000, paymentMethod: "M-Pesa", receiptNumber: "SDA-REC-8921" },
      { id: "t-102", memberId: "mem-2", memberName: "Sister Grace Wanjiku", date: "2026-12-05", tithe: 12000, combinedOffering: 2500, localBudget: 2000, campMeeting: 1500, paymentMethod: "M-Pesa", receiptNumber: "SDA-REC-8922" },
      { id: "t-103", memberId: "mem-3", memberName: "Deacon Samuel Kiprono", date: "2026-11-28", tithe: 9500, combinedOffering: 1800, localBudget: 1200, campMeeting: 1000, paymentMethod: "Cash", receiptNumber: "SDA-REC-8840" },
      { id: "t-104", memberId: "mem-4", memberName: "Dr. Rachel Barasa", date: "2026-11-28", tithe: 25000, combinedOffering: 6000, localBudget: 4000, campMeeting: 3000, paymentMethod: "Bank Transfer", receiptNumber: "SDA-REC-8841" },
    ],
    ssClasses: [
      { id: "ss-cradle", name: "Cradle Roll", category: "Children", targetAge: "0-3 yrs", teacher: "Sister Naomi", attendanceCount: 14, dailyStudyCount: 8, offeringAmount: 1200 },
      { id: "ss-kinder", name: "Kindergarten", category: "Children", targetAge: "4-6 yrs", teacher: "Sister Ruth", attendanceCount: 22, dailyStudyCount: 17, offeringAmount: 1850 },
      { id: "ss-primary", name: "Primary", category: "Children", targetAge: "7-9 yrs", teacher: "Brother Joshua", attendanceCount: 28, dailyStudyCount: 21, offeringAmount: 2400 },
      { id: "ss-junior", name: "Junior", category: "Children", targetAge: "10-12 yrs", teacher: "Sister Miriam", attendanceCount: 25, dailyStudyCount: 19, offeringAmount: 2100 },
      { id: "ss-earliteen", name: "Earliteen", category: "Youth", targetAge: "13-14 yrs", teacher: "Elder Nathan", attendanceCount: 20, dailyStudyCount: 15, offeringAmount: 2800 },
      { id: "ss-youth", name: "Youth", category: "Youth", targetAge: "15-30 yrs", teacher: "Pr. James Mutua", attendanceCount: 45, dailyStudyCount: 32, offeringAmount: 5600 },
      { id: "ss-adult1", name: "Adult Class 1 (Berean)", category: "Adult", targetAge: "Adults", teacher: "Elder Ochieng", attendanceCount: 65, dailyStudyCount: 54, offeringAmount: 11200 },
      { id: "ss-adult2", name: "Adult Class 2 (Shalom)", category: "Adult", targetAge: "Adults", teacher: "Sister Grace", attendanceCount: 58, dailyStudyCount: 48, offeringAmount: 9800 },
    ],
    quarterly: SEED_QUARTERLY,
    pushSubscriptions: [],
    vapidKeys: null,
    serviceOrders: [],
  };
}

// Backward-compatible normalization: DB files written before a field existed
// get safe defaults on read (persisted on next write), never data loss.
function normalizeDB(db: OfficeDB): OfficeDB {
  if (!Array.isArray(db.pushSubscriptions)) db.pushSubscriptions = [];
  if (!Array.isArray(db.serviceOrders)) db.serviceOrders = [];
  const vk = db.vapidKeys as { publicKey?: unknown; privateKey?: unknown } | null | undefined;
  if (!vk || typeof vk.publicKey !== "string" || !vk.publicKey || typeof vk.privateKey !== "string" || !vk.privateKey) {
    db.vapidKeys = null;
  }
  return db;
}

function writeDB(db: OfficeDB): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export function readDB(): OfficeDB {
  if (!fs.existsSync(DB_FILE)) {
    const db = seedDB();
    writeDB(db);
    return db;
  }
  const parsed = normalizeDB(JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as OfficeDB);
  if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
    const seeded = seedDB();
    writeDB({ ...parsed, users: seeded.users });
    return { ...parsed, users: seeded.users };
  }
  return parsed;
}

/** Read-modify-write. Single-process container: sync fs keeps this race-free. */
export function mutateDB<T>(fn: (db: OfficeDB) => T): T {
  const db = readDB();
  const result = fn(db);
  writeDB(db);
  return result;
}
