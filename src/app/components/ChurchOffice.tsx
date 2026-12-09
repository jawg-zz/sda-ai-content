"use client";

import { useState, useEffect, useMemo } from "react";

// ACMS Member Model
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

// Stewardship / Tithes & Offerings Model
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

// Sabbath School Class Model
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

// Quarterly Statistical Return Model
export interface QuarterlyReportData {
  quarter: string; // e.g. "Q4 2026"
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

// Pre-seeded realistic SDA members
const SEED_MEMBERS: Member[] = [
  {
    id: "mem-1",
    membershipId: "ACMS-KE-00421",
    fullName: "Elder David Ochieng",
    phone: "+254 712 345 678",
    email: "david.ochieng@adventist.ke",
    baptismDate: "2008-04-12",
    status: "Active",
    district: "Nairobi Central",
    ssUnit: "Adult Class 1"
  },
  {
    id: "mem-2",
    membershipId: "ACMS-KE-00422",
    fullName: "Sister Grace Wanjiku",
    phone: "+254 723 456 789",
    email: "grace.wanjiku@adventist.ke",
    baptismDate: "2015-08-22",
    status: "Active",
    district: "Upper Hill",
    ssUnit: "Adult Class 2"
  },
  {
    id: "mem-3",
    membershipId: "ACMS-KE-00423",
    fullName: "Deacon Samuel Kiprono",
    phone: "+254 734 567 890",
    email: "samuel.kiprono@gmail.com",
    baptismDate: "2012-11-03",
    status: "Active",
    district: "Nairobi Central",
    ssUnit: "Youth"
  },
  {
    id: "mem-4",
    membershipId: "ACMS-KE-00424",
    fullName: "Dr. Rachel Barasa",
    phone: "+254 745 678 901",
    email: "rachel.barasa@uonbi.ac.ke",
    baptismDate: "2019-03-16",
    status: "Active",
    district: "Westlands",
    ssUnit: "Adult Class 1"
  },
  {
    id: "mem-5",
    membershipId: "ACMS-KE-00425",
    fullName: "Brian Mwangi",
    phone: "+254 756 789 012",
    email: "bmwangi@techsda.org",
    baptismDate: "2023-12-09",
    status: "Candidate",
    district: "Parklands",
    ssUnit: "Earliteen"
  },
  {
    id: "mem-6",
    membershipId: "ACMS-KE-00426",
    fullName: "Eunice Kwamboka",
    phone: "+254 767 890 123",
    email: "ekwamboka@kisii.go.ke",
    baptismDate: "2017-06-24",
    status: "Transferred",
    district: "South Kenya",
    ssUnit: "Adult Class 2"
  }
];

// Pre-seeded weekly stewardship entries
const SEED_STEWARDSHIP: StewardshipEntry[] = [
  {
    id: "t-101",
    memberId: "mem-1",
    memberName: "Elder David Ochieng",
    date: "2026-12-05",
    tithe: 18500,
    combinedOffering: 4500,
    localBudget: 3000,
    campMeeting: 2000,
    paymentMethod: "M-Pesa",
    receiptNumber: "SDA-REC-8921"
  },
  {
    id: "t-102",
    memberId: "mem-2",
    memberName: "Sister Grace Wanjiku",
    date: "2026-12-05",
    tithe: 12000,
    combinedOffering: 2500,
    localBudget: 2000,
    campMeeting: 1500,
    paymentMethod: "M-Pesa",
    receiptNumber: "SDA-REC-8922"
  },
  {
    id: "t-103",
    memberId: "mem-3",
    memberName: "Deacon Samuel Kiprono",
    date: "2026-11-28",
    tithe: 9500,
    combinedOffering: 1800,
    localBudget: 1200,
    campMeeting: 1000,
    paymentMethod: "Cash",
    receiptNumber: "SDA-REC-8840"
  },
  {
    id: "t-104",
    memberId: "mem-4",
    memberName: "Dr. Rachel Barasa",
    date: "2026-11-28",
    tithe: 25000,
    combinedOffering: 6000,
    localBudget: 4000,
    campMeeting: 3000,
    paymentMethod: "Bank Transfer",
    receiptNumber: "SDA-REC-8841"
  }
];

const DEFAULT_SS_CLASSES: SabbathSchoolClass[] = [
  { id: "ss-cradle", name: "Cradle Roll", category: "Children", targetAge: "0-3 yrs", teacher: "Sister Naomi", attendanceCount: 14, dailyStudyCount: 8, offeringAmount: 1200 },
  { id: "ss-kinder", name: "Kindergarten", category: "Children", targetAge: "4-6 yrs", teacher: "Sister Ruth", attendanceCount: 22, dailyStudyCount: 17, offeringAmount: 1850 },
  { id: "ss-primary", name: "Primary", category: "Children", targetAge: "7-9 yrs", teacher: "Brother Joshua", attendanceCount: 28, dailyStudyCount: 21, offeringAmount: 2400 },
  { id: "ss-junior", name: "Junior", category: "Children", targetAge: "10-12 yrs", teacher: "Sister Miriam", attendanceCount: 25, dailyStudyCount: 19, offeringAmount: 2100 },
  { id: "ss-earliteen", name: "Earliteen", category: "Youth", targetAge: "13-14 yrs", teacher: "Elder Nathan", attendanceCount: 20, dailyStudyCount: 15, offeringAmount: 2800 },
  { id: "ss-youth", name: "Youth", category: "Youth", targetAge: "15-30 yrs", teacher: "Pr. James Mutua", attendanceCount: 45, dailyStudyCount: 32, offeringAmount: 5600 },
  { id: "ss-adult1", name: "Adult Class 1 (Berean)", category: "Adult", targetAge: "Adults", teacher: "Elder Ochieng", attendanceCount: 65, dailyStudyCount: 54, offeringAmount: 11200 },
  { id: "ss-adult2", name: "Adult Class 2 (Shalom)", category: "Adult", targetAge: "Adults", teacher: "Sister Grace", attendanceCount: 58, dailyStudyCount: 48, offeringAmount: 9800 }
];

const STORAGE_KEYS = {
  MEMBERS: "sda-office-members",
  STEWARDSHIP: "sda-office-stewardship",
  SS_CLASSES: "sda-office-ss-classes",
  QUARTERLY: "sda-office-quarterly"
};

interface ChurchOfficeProps {
  onClose?: () => void;
}

export default function ChurchOffice({ onClose }: ChurchOfficeProps) {
  const [activeTab, setActiveTab] = useState<"members" | "tithes" | "sabbath-school" | "quarterly">("members");

  // 1. Members State
  const [members, setMembers] = useState<Member[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState<string>("All");
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);

  // Form State for Member Modal
  const [mName, setMName] = useState("");
  const [mPhone, setMPhone] = useState("");
  const [mEmail, setMEmail] = useState("");
  const [mBaptism, setMBaptism] = useState("");
  const [mStatus, setMStatus] = useState<Member["status"]>("Active");
  const [mDistrict, setMDistrict] = useState("Nairobi Central");
  const [mUnit, setMUnit] = useState("Adult Class 1");

  // 2. Stewardship State
  const [stewardship, setStewardship] = useState<StewardshipEntry[]>([]);
  const [stewardshipSearch, setStewardshipSearch] = useState("");
  const [sMemberId, setSMemberId] = useState("");
  const [sDate, setSDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [sTithe, setSTithe] = useState<string>("");
  const [sCombined, setSCombined] = useState<string>("");
  const [sLocal, setSLocal] = useState<string>("");
  const [sCamp, setSCamp] = useState<string>("");
  const [sMethod, setSMethod] = useState<StewardshipEntry["paymentMethod"]>("M-Pesa");

  // 3. Sabbath School State
  const [ssClasses, setSsClasses] = useState<SabbathSchoolClass[]>([]);
  const [ssSavedNotice, setSsSavedNotice] = useState(false);

  // 4. Quarterly State
  const [quarterly, setQuarterly] = useState<QuarterlyReportData>({
    quarter: "Q4 2026",
    year: 2026,
    startingMembership: 240,
    additionsBaptism: 14,
    additionsFaith: 3,
    additionsLetter: 5,
    deductionsDeath: 1,
    deductionsLetter: 4,
    deductionsMissing: 0,
    endingMembership: 257,
    reportedBy: "Elder David Ochieng (Church Clerk)",
    preparedDate: "2026-12-09"
  });

  // Initialize from LocalStorage or Seeds
  useEffect(() => {
    try {
      const rawMem = localStorage.getItem(STORAGE_KEYS.MEMBERS);
      if (rawMem) {
        setMembers(JSON.parse(rawMem));
      } else {
        setMembers(SEED_MEMBERS);
        localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(SEED_MEMBERS));
      }

      const rawStew = localStorage.getItem(STORAGE_KEYS.STEWARDSHIP);
      if (rawStew) {
        setStewardship(JSON.parse(rawStew));
      } else {
        setStewardship(SEED_STEWARDSHIP);
        localStorage.setItem(STORAGE_KEYS.STEWARDSHIP, JSON.stringify(SEED_STEWARDSHIP));
      }

      const rawSS = localStorage.getItem(STORAGE_KEYS.SS_CLASSES);
      if (rawSS) {
        setSsClasses(JSON.parse(rawSS));
      } else {
        setSsClasses(DEFAULT_SS_CLASSES);
        localStorage.setItem(STORAGE_KEYS.SS_CLASSES, JSON.stringify(DEFAULT_SS_CLASSES));
      }

      const rawQ = localStorage.getItem(STORAGE_KEYS.QUARTERLY);
      if (rawQ) {
        setQuarterly(JSON.parse(rawQ));
      }
    } catch (e) {
      console.error("Storage loading error:", e);
    }
  }, []);

  // Sync helpers
  const saveMembers = (newMembers: Member[]) => {
    setMembers(newMembers);
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(newMembers));
  };

  const saveStewardship = (newStew: StewardshipEntry[]) => {
    setStewardship(newStew);
    localStorage.setItem(STORAGE_KEYS.STEWARDSHIP, JSON.stringify(newStew));
  };

  const saveSSClasses = (classes: SabbathSchoolClass[]) => {
    setSsClasses(classes);
    localStorage.setItem(STORAGE_KEYS.SS_CLASSES, JSON.stringify(classes));
  };

  const saveQuarterly = (rep: QuarterlyReportData) => {
    setQuarterly(rep);
    localStorage.setItem(STORAGE_KEYS.QUARTERLY, JSON.stringify(rep));
  };

  // Member CRUD
  const openNewMemberModal = () => {
    setEditingMember(null);
    setMName("");
    setMPhone("");
    setMEmail("");
    setMBaptism(new Date().toISOString().split("T")[0]);
    setMStatus("Active");
    setMDistrict("Nairobi Central");
    setMUnit("Adult Class 1");
    setShowMemberModal(true);
  };

  const openEditMemberModal = (m: Member) => {
    setEditingMember(m);
    setMName(m.fullName);
    setMPhone(m.phone);
    setMEmail(m.email);
    setMBaptism(m.baptismDate);
    setMStatus(m.status);
    setMDistrict(m.district);
    setMUnit(m.ssUnit);
    setShowMemberModal(true);
  };

  const handleSaveMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;

    if (editingMember) {
      const updated = members.map((m) =>
        m.id === editingMember.id
          ? {
              ...m,
              fullName: mName.trim(),
              phone: mPhone.trim(),
              email: mEmail.trim(),
              baptismDate: mBaptism,
              status: mStatus,
              district: mDistrict,
              ssUnit: mUnit
            }
          : m
      );
      saveMembers(updated);
    } else {
      const newId = `mem-${Date.now()}`;
      const newAcms = `ACMS-KE-${Math.floor(10000 + Math.random() * 90000)}`;
      const newM: Member = {
        id: newId,
        membershipId: newAcms,
        fullName: mName.trim(),
        phone: mPhone.trim(),
        email: mEmail.trim(),
        baptismDate: mBaptism || new Date().toISOString().split("T")[0],
        status: mStatus,
        district: mDistrict,
        ssUnit: mUnit
      };
      saveMembers([newM, ...members]);
    }
    setShowMemberModal(false);
  };

  const handleDeleteMember = (id: string) => {
    if (confirm("Are you sure you want to delete this church member record?")) {
      saveMembers(members.filter((m) => m.id !== id));
    }
  };

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      const matchesStatus = memberStatusFilter === "All" || m.status === memberStatusFilter;
      const q = memberSearch.trim().toLowerCase();
      const matchesQ =
        !q ||
        m.fullName.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.membershipId.toLowerCase().includes(q);
      return matchesStatus && matchesQ;
    });
  }, [members, memberStatusFilter, memberSearch]);

  // Stewardship Handlers
  const handleAddStewardship = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sMemberId) {
      alert("Please select a church member.");
      return;
    }
    const member = members.find((m) => m.id === sMemberId);
    const newEntry: StewardshipEntry = {
      id: `t-${Date.now()}`,
      memberId: sMemberId,
      memberName: member ? member.fullName : "General Member",
      date: sDate,
      tithe: parseFloat(sTithe) || 0,
      combinedOffering: parseFloat(sCombined) || 0,
      localBudget: parseFloat(sLocal) || 0,
      campMeeting: parseFloat(sCamp) || 0,
      paymentMethod: sMethod,
      receiptNumber: `SDA-REC-${Math.floor(1000 + Math.random() * 9000)}`
    };

    saveStewardship([newEntry, ...stewardship]);
    setSTithe("");
    setSCombined("");
    setSLocal("");
    setSCamp("");
  };

  const exportStewardshipCsv = () => {
    const headers = ["Receipt No", "Date", "Member Name", "Tithe (KES)", "Combined Offering (KES)", "Local Budget (KES)", "Camp Meeting (KES)", "Payment Method"];
    const rows = stewardship.map((s) => [
      s.receiptNumber,
      s.date,
      `"${s.memberName}"`,
      s.tithe.toFixed(2),
      s.combinedOffering.toFixed(2),
      s.localBudget.toFixed(2),
      s.campMeeting.toFixed(2),
      s.paymentMethod
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SDA_Stewardship_Statement_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stewardshipTotals = useMemo(() => {
    return stewardship.reduce(
      (acc, curr) => {
        acc.tithe += curr.tithe;
        acc.combined += curr.combinedOffering;
        acc.localBudget += curr.localBudget;
        acc.campMeeting += curr.campMeeting;
        acc.grandTotal += curr.tithe + curr.combinedOffering + curr.localBudget + curr.campMeeting;
        return acc;
      },
      { tithe: 0, combined: 0, localBudget: 0, campMeeting: 0, grandTotal: 0 }
    );
  }, [stewardship]);

  const filteredStewardship = useMemo(() => {
    const q = stewardshipSearch.trim().toLowerCase();
    if (!q) return stewardship;
    return stewardship.filter(
      (s) =>
        s.memberName.toLowerCase().includes(q) ||
        s.receiptNumber.toLowerCase().includes(q) ||
        s.paymentMethod.toLowerCase().includes(q)
    );
  }, [stewardship, stewardshipSearch]);

  // SS Unit Handlers
  const handleUpdateSSCounter = (id: string, field: "attendanceCount" | "dailyStudyCount" | "offeringAmount", delta: number) => {
    const updated = ssClasses.map((c) => {
      if (c.id === id) {
        const newVal = Math.max(0, (c[field] || 0) + delta);
        return { ...c, [field]: newVal };
      }
      return c;
    });
    saveSSClasses(updated);
  };

  const handleSaveSSReport = () => {
    saveSSClasses(ssClasses);
    setSsSavedNotice(true);
    setTimeout(() => setSsSavedNotice(false), 2500);
  };

  // Quarterly Handlers
  const calculatedEnding =
    quarterly.startingMembership +
    quarterly.additionsBaptism +
    quarterly.additionsFaith +
    quarterly.additionsLetter -
    quarterly.deductionsDeath -
    quarterly.deductionsLetter -
    quarterly.deductionsMissing;

  const exportQuarterlyCsv = () => {
    const lines = [
      ["SEVENTH-DAY ADVENTIST CHURCH - STATISTICAL REPORT RETURN"],
      [`Quarter: ${quarterly.quarter} ${quarterly.year}`],
      [`Prepared By: ${quarterly.reportedBy}`],
      [`Date: ${quarterly.preparedDate}`],
      [""],
      ["Category", "Count"],
      ["A. Beginning Membership", quarterly.startingMembership],
      ["B. Additions by Baptism", quarterly.additionsBaptism],
      ["C. Additions by Profession of Faith", quarterly.additionsFaith],
      ["D. Additions by Letter of Transfer", quarterly.additionsLetter],
      ["Total Additions", quarterly.additionsBaptism + quarterly.additionsFaith + quarterly.additionsLetter],
      ["E. Deductions by Death", quarterly.deductionsDeath],
      ["F. Deductions by Letter of Transfer", quarterly.deductionsLetter],
      ["G. Deductions by Removal / Missing", quarterly.deductionsMissing],
      ["Total Deductions", quarterly.deductionsDeath + quarterly.deductionsLetter + quarterly.deductionsMissing],
      ["H. Net Ending Membership", calculatedEnding]
    ];

    const csvContent = lines.map((l) => l.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SDA_Quarterly_Return_${quarterly.quarter.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="church-office-modal" role="dialog" aria-label="SDA Church Office Workspace">
      <div className="office-container">
        {/* Header */}
        <div className="office-header">
          <div className="office-title-wrap">
            <span className="office-badge-icon">🏛️</span>
            <div>
              <div className="office-subheading">Seventh-day Adventist Church Office</div>
              <h2 className="office-title">Ecclesia Secretariat & Stewardship Hub</h2>
            </div>
          </div>
          <button type="button" className="clear-btn" onClick={onClose} aria-label="Close office">
            ✕
          </button>
        </div>

        {/* Office Navigation Tabs */}
        <div className="office-tabs" role="tablist">
          <button
            type="button"
            className={`office-tab ${activeTab === "members" ? "active" : ""}`}
            onClick={() => setActiveTab("members")}
          >
            📋 Members Registry ({members.length})
          </button>
          <button
            type="button"
            className={`office-tab ${activeTab === "tithes" ? "active" : ""}`}
            onClick={() => setActiveTab("tithes")}
          >
            💰 Tithes & Stewardship
          </button>
          <button
            type="button"
            className={`office-tab ${activeTab === "sabbath-school" ? "active" : ""}`}
            onClick={() => setActiveTab("sabbath-school")}
          >
            📖 Sabbath School Units
          </button>
          <button
            type="button"
            className={`office-tab ${activeTab === "quarterly" ? "active" : ""}`}
            onClick={() => setActiveTab("quarterly")}
          >
            📊 Quarterly Statistical Return
          </button>
        </div>

        {/* Content Area */}
        <div className="office-content">
          {/* TAB 1: MEMBERS REGISTRY */}
          {activeTab === "members" && (
            <div className="office-panel">
              <div className="office-panel-toolbar">
                <div className="office-search-wrap">
                  <input
                    type="text"
                    placeholder="Search by name, phone, email, or ACMS ID..."
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    className="office-input search-input"
                  />
                </div>
                <div className="office-filter-group">
                  <select
                    value={memberStatusFilter}
                    onChange={(e) => setMemberStatusFilter(e.target.value)}
                    className="office-select"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Candidate">Candidate</option>
                    <option value="Transferred">Transferred</option>
                  </select>
                  <button type="button" className="office-primary-btn" onClick={openNewMemberModal}>
                    + Add Member
                  </button>
                </div>
              </div>

              {/* Members Table */}
              <div className="office-table-wrapper">
                <table className="office-table">
                  <thead>
                    <tr>
                      <th>ACMS ID</th>
                      <th>Full Name</th>
                      <th>Contact</th>
                      <th>Baptism Date</th>
                      <th>Status</th>
                      <th>District / Unit</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="office-empty-cell">
                          No church members found matching the criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <span className="acms-code-badge">{m.membershipId}</span>
                          </td>
                          <td className="member-name-cell">
                            <strong>{m.fullName}</strong>
                          </td>
                          <td>
                            <div className="contact-sub">{m.phone}</div>
                            <div className="contact-sub email">{m.email}</div>
                          </td>
                          <td>
                            <span className="date-pill">{m.baptismDate}</span>
                          </td>
                          <td>
                            <span
                              className={`status-chip ${
                                m.status === "Active"
                                  ? "status-active"
                                  : m.status === "Candidate"
                                  ? "status-candidate"
                                  : "status-transferred"
                              }`}
                            >
                              {m.status}
                            </span>
                          </td>
                          <td>
                            <div>{m.district}</div>
                            <small className="unit-label">{m.ssUnit}</small>
                          </td>
                          <td>
                            <div className="actions-cell">
                              <button
                                type="button"
                                className="office-table-action-btn"
                                onClick={() => openEditMemberModal(m)}
                                title="Edit member"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                className="office-table-action-btn delete"
                                onClick={() => handleDeleteMember(m.id)}
                                title="Delete member"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: TITHES & STEWARDSHIP */}
          {activeTab === "tithes" && (
            <div className="office-panel">
              {/* Financial Metrics Row */}
              <div className="stewardship-metrics-grid">
                <div className="stewardship-metric-card gold">
                  <div className="metric-eyebrow">Conference Remittance (100%)</div>
                  <div className="metric-value">KES {stewardshipTotals.tithe.toLocaleString()}</div>
                  <div className="metric-desc">Sacred Tithe · Malachi 3:10</div>
                </div>
                <div className="stewardship-metric-card green">
                  <div className="metric-eyebrow">Local Budget Retained</div>
                  <div className="metric-value">KES {stewardshipTotals.localBudget.toLocaleString()}</div>
                  <div className="metric-desc">Church maintenance & local ministry</div>
                </div>
                <div className="stewardship-metric-card">
                  <div className="metric-eyebrow">Combined & Camp Offerings</div>
                  <div className="metric-value">
                    KES {(stewardshipTotals.combined + stewardshipTotals.campMeeting).toLocaleString()}
                  </div>
                  <div className="metric-desc">World mission and camp evangelism</div>
                </div>
                <div className="stewardship-metric-card total">
                  <div className="metric-eyebrow">Gross Total Stewardship</div>
                  <div className="metric-value">KES {stewardshipTotals.grandTotal.toLocaleString()}</div>
                  <div className="metric-desc">{stewardship.length} total receipts recorded</div>
                </div>
              </div>

              {/* Stewardship Entry Form */}
              <div className="stewardship-form-card">
                <h4 className="card-inner-title">Record Weekly Tithe & Offering</h4>
                <form onSubmit={handleAddStewardship} className="stewardship-form-grid">
                  <div className="form-cell">
                    <label>Select Member</label>
                    <select
                      value={sMemberId}
                      onChange={(e) => setSMemberId(e.target.value)}
                      required
                      className="office-select"
                    >
                      <option value="">-- Choose Member --</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.fullName} ({m.membershipId})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-cell">
                    <label>Date</label>
                    <input
                      type="date"
                      value={sDate}
                      onChange={(e) => setSDate(e.target.value)}
                      required
                      className="office-input"
                    />
                  </div>
                  <div className="form-cell">
                    <label>Tithe (KES)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={sTithe}
                      onChange={(e) => setSTithe(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div className="form-cell">
                    <label>Combined Offering (KES)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={sCombined}
                      onChange={(e) => setSCombined(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div className="form-cell">
                    <label>Local Church Budget (KES)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={sLocal}
                      onChange={(e) => setSLocal(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div className="form-cell">
                    <label>Camp Meeting (KES)</label>
                    <input
                      type="number"
                      step="any"
                      placeholder="0.00"
                      value={sCamp}
                      onChange={(e) => setSCamp(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div className="form-cell">
                    <label>Payment Method</label>
                    <select
                      value={sMethod}
                      onChange={(e) => setSMethod(e.target.value as StewardshipEntry["paymentMethod"])}
                      className="office-select"
                    >
                      <option value="M-Pesa">M-Pesa Paybill / Till</option>
                      <option value="Cash">Cash Envelope</option>
                      <option value="Bank Transfer">Bank Transfer / Cheque</option>
                    </select>
                  </div>
                  <div className="form-cell submit-cell">
                    <label>&nbsp;</label>
                    <button type="submit" className="office-primary-btn full-width">
                      💾 Post Receipt
                    </button>
                  </div>
                </form>
              </div>

              {/* Giving History Table */}
              <div className="stewardship-history-wrap">
                <div className="history-header-row">
                  <h4>Transaction & Remittance Ledger</h4>
                  <div className="history-actions-row">
                    <input
                      type="text"
                      placeholder="Filter receipts..."
                      value={stewardshipSearch}
                      onChange={(e) => setStewardshipSearch(e.target.value)}
                      className="office-input small-input"
                    />
                    <button type="button" className="office-secondary-btn" onClick={exportStewardshipCsv}>
                      📥 Export Statement (CSV)
                    </button>
                  </div>
                </div>

                <div className="office-table-wrapper">
                  <table className="office-table">
                    <thead>
                      <tr>
                        <th>Receipt No</th>
                        <th>Date</th>
                        <th>Member Name</th>
                        <th>Tithe</th>
                        <th>Combined</th>
                        <th>Local Budget</th>
                        <th>Camp Mtg</th>
                        <th>Method</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStewardship.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="office-empty-cell">
                            No transactions recorded.
                          </td>
                        </tr>
                      ) : (
                        filteredStewardship.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <span className="receipt-pill">{item.receiptNumber}</span>
                            </td>
                            <td>{item.date}</td>
                            <td>
                              <strong>{item.memberName}</strong>
                            </td>
                            <td className="amount-col">KES {item.tithe.toLocaleString()}</td>
                            <td className="amount-col">KES {item.combinedOffering.toLocaleString()}</td>
                            <td className="amount-col">KES {item.localBudget.toLocaleString()}</td>
                            <td className="amount-col">KES {item.campMeeting.toLocaleString()}</td>
                            <td>
                              <span className="method-tag">{item.paymentMethod}</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SABBATH SCHOOL UNITS */}
          {activeTab === "sabbath-school" && (
            <div className="office-panel">
              <div className="ss-panel-head">
                <div>
                  <h3 className="section-title">Weekly Sabbath School Unit Records</h3>
                  <p className="section-desc">
                    Track attendance, Daily Lesson Study percentages, and mission offerings per class division.
                  </p>
                </div>
                <div className="ss-actions">
                  {ssSavedNotice && <span className="saved-badge">✓ Local Record Saved</span>}
                  <button type="button" className="office-primary-btn" onClick={handleSaveSSReport}>
                    💾 Save Weekly SS Report
                  </button>
                </div>
              </div>

              <div className="ss-cards-grid">
                {ssClasses.map((cls) => (
                  <div key={cls.id} className="ss-class-card">
                    <div className="ss-card-header">
                      <div>
                        <span className="ss-cat-tag">{cls.category}</span>
                        <h4 className="ss-class-name">{cls.name}</h4>
                        <span className="ss-teacher">Teacher: {cls.teacher}</span>
                      </div>
                      <span className="ss-age-pill">{cls.targetAge}</span>
                    </div>

                    <div className="ss-counters-grid">
                      <div className="counter-box">
                        <span className="counter-label">Attendance</span>
                        <div className="counter-stepper">
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => handleUpdateSSCounter(cls.id, "attendanceCount", -1)}
                          >
                            -
                          </button>
                          <span className="counter-value">{cls.attendanceCount}</span>
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => handleUpdateSSCounter(cls.id, "attendanceCount", 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="counter-box">
                        <span className="counter-label">Daily Lesson Study</span>
                        <div className="counter-stepper">
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => handleUpdateSSCounter(cls.id, "dailyStudyCount", -1)}
                          >
                            -
                          </button>
                          <span className="counter-value">{cls.dailyStudyCount}</span>
                          <button
                            type="button"
                            className="step-btn"
                            onClick={() => handleUpdateSSCounter(cls.id, "dailyStudyCount", 1)}
                          >
                            +
                          </button>
                        </div>
                        <small className="study-rate">
                          {cls.attendanceCount > 0
                            ? Math.round((cls.dailyStudyCount / cls.attendanceCount) * 100)
                            : 0}
                          % daily
                        </small>
                      </div>

                      <div className="counter-box full-width">
                        <span className="counter-label">Mission Offering (KES)</span>
                        <div className="offering-input-row">
                          <input
                            type="number"
                            step="any"
                            value={cls.offeringAmount}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const updated = ssClasses.map((c) =>
                                c.id === cls.id ? { ...c, offeringAmount: val } : c
                              );
                              saveSSClasses(updated);
                            }}
                            className="office-input ss-offering-field"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: QUARTERLY STATISTICAL REPORT */}
          {activeTab === "quarterly" && (
            <div className="office-panel">
              <div className="ss-panel-head">
                <div>
                  <h3 className="section-title">General Conference / Union Statistical Return</h3>
                  <p className="section-desc">
                    Official quarterly Secretariat audit table for conference reporting and church ledger auditing.
                  </p>
                </div>
                <button type="button" className="office-primary-btn" onClick={exportQuarterlyCsv}>
                  📥 1-Click Export Quarterly Return (CSV)
                </button>
              </div>

              {/* Quarterly Meta Controls */}
              <div className="quarterly-meta-bar">
                <div className="quarterly-meta-cell">
                  <label>Reporting Quarter</label>
                  <input
                    type="text"
                    value={quarterly.quarter}
                    onChange={(e) => saveQuarterly({ ...quarterly, quarter: e.target.value })}
                    className="office-input small"
                  />
                </div>
                <div className="quarterly-meta-cell">
                  <label>Year</label>
                  <input
                    type="number"
                    value={quarterly.year}
                    onChange={(e) => saveQuarterly({ ...quarterly, year: parseInt(e.target.value) || 2026 })}
                    className="office-input small"
                  />
                </div>
                <div className="quarterly-meta-cell flex-2">
                  <label>Prepared By / Church Clerk</label>
                  <input
                    type="text"
                    value={quarterly.reportedBy}
                    onChange={(e) => saveQuarterly({ ...quarterly, reportedBy: e.target.value })}
                    className="office-input"
                  />
                </div>
              </div>

              {/* Secretariat Reconciliation Card */}
              <div className="quarterly-audit-card">
                <table className="quarterly-audit-table">
                  <thead>
                    <tr>
                      <th>Section Code</th>
                      <th>Membership Activity / Metric</th>
                      <th>Count</th>
                      <th>Notes / Policy Reference</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="audit-highlight-row">
                      <td><strong>A</strong></td>
                      <td><strong>Starting Membership (Beginning of Quarter)</strong></td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.startingMembership}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, startingMembership: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Verified against previous quarter ending ledger</td>
                    </tr>
                    <tr className="group-heading-row">
                      <td colSpan={4}><strong>ADDITIONS TO MEMBERSHIP</strong></td>
                    </tr>
                    <tr>
                      <td>B.1</td>
                      <td>Additions: By Baptism</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.additionsBaptism}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, additionsBaptism: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Public evangelistic & pastorate baptisms</td>
                    </tr>
                    <tr>
                      <td>B.2</td>
                      <td>Additions: By Profession of Faith</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.additionsFaith}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, additionsFaith: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Re-affirmations and previous immersion</td>
                    </tr>
                    <tr>
                      <td>B.3</td>
                      <td>Additions: By Letter of Transfer</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.additionsLetter}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, additionsLetter: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Transfers approved by church business session</td>
                    </tr>
                    <tr className="subtotal-row">
                      <td>&nbsp;</td>
                      <td>Total Additions</td>
                      <td>
                        <strong>
                          +{quarterly.additionsBaptism + quarterly.additionsFaith + quarterly.additionsLetter}
                        </strong>
                      </td>
                      <td>&nbsp;</td>
                    </tr>

                    <tr className="group-heading-row">
                      <td colSpan={4}><strong>DEDUCTIONS FROM MEMBERSHIP</strong></td>
                    </tr>
                    <tr>
                      <td>C.1</td>
                      <td>Deductions: By Death (Asleep in Christ)</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.deductionsDeath}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, deductionsDeath: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Deceased brethren awaiting the First Resurrection</td>
                    </tr>
                    <tr>
                      <td>C.2</td>
                      <td>Deductions: By Letter of Transfer</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.deductionsLetter}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, deductionsLetter: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Transferred to sister churches in ACMS</td>
                    </tr>
                    <tr>
                      <td>C.3</td>
                      <td>Deductions: By Removal / Missing</td>
                      <td>
                        <input
                          type="number"
                          value={quarterly.deductionsMissing}
                          onChange={(e) =>
                            saveQuarterly({ ...quarterly, deductionsMissing: parseInt(e.target.value) || 0 })
                          }
                          className="office-input table-num-input"
                        />
                      </td>
                      <td>Discipline or missing without known contact</td>
                    </tr>
                    <tr className="subtotal-row">
                      <td>&nbsp;</td>
                      <td>Total Deductions</td>
                      <td>
                        <strong>
                          -{quarterly.deductionsDeath + quarterly.deductionsLetter + quarterly.deductionsMissing}
                        </strong>
                      </td>
                      <td>&nbsp;</td>
                    </tr>

                    <tr className="audit-total-row">
                      <td><strong>H</strong></td>
                      <td><strong>Ending Membership Count (Net)</strong></td>
                      <td>
                        <span className="net-membership-badge">{calculatedEnding}</span>
                      </td>
                      <td>Calculated = A + Additions − Deductions</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Member Modal for Add/Edit */}
        {showMemberModal && (
          <div className="office-sub-modal-overlay">
            <div className="office-sub-modal">
              <div className="modal-header">
                <h3>{editingMember ? "Edit Member Record" : "Register New Church Member"}</h3>
                <button type="button" className="clear-btn" onClick={() => setShowMemberModal(false)}>
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveMember} className="modal-body-form">
                <div className="form-row">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Elder David Ochieng"
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    className="office-input"
                  />
                </div>
                <div className="form-row-grid">
                  <div>
                    <label>Phone Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="+254 7..."
                      value={mPhone}
                      onChange={(e) => setMPhone(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div>
                    <label>Email Address</label>
                    <input
                      type="email"
                      placeholder="member@adventist.ke"
                      value={mEmail}
                      onChange={(e) => setMEmail(e.target.value)}
                      className="office-input"
                    />
                  </div>
                </div>
                <div className="form-row-grid">
                  <div>
                    <label>Baptism Date</label>
                    <input
                      type="date"
                      value={mBaptism}
                      onChange={(e) => setMBaptism(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div>
                    <label>Member Status</label>
                    <select
                      value={mStatus}
                      onChange={(e) => setMStatus(e.target.value as Member["status"])}
                      className="office-select"
                    >
                      <option value="Active">Active</option>
                      <option value="Candidate">Candidate</option>
                      <option value="Transferred">Transferred</option>
                    </select>
                  </div>
                </div>
                <div className="form-row-grid">
                  <div>
                    <label>Geographic District</label>
                    <input
                      type="text"
                      placeholder="e.g. Nairobi Central"
                      value={mDistrict}
                      onChange={(e) => setMDistrict(e.target.value)}
                      className="office-input"
                    />
                  </div>
                  <div>
                    <label>Sabbath School Unit</label>
                    <select
                      value={mUnit}
                      onChange={(e) => setMUnit(e.target.value)}
                      className="office-select"
                    >
                      <option value="Cradle Roll">Cradle Roll (0-3)</option>
                      <option value="Kindergarten">Kindergarten (4-6)</option>
                      <option value="Primary">Primary (7-9)</option>
                      <option value="Junior">Junior (10-12)</option>
                      <option value="Earliteen">Earliteen (13-14)</option>
                      <option value="Youth">Youth (15-30)</option>
                      <option value="Adult Class 1">Adult Class 1</option>
                      <option value="Adult Class 2">Adult Class 2</option>
                    </select>
                  </div>
                </div>
                <div className="modal-actions-bar">
                  <button
                    type="button"
                    className="office-secondary-btn"
                    onClick={() => setShowMemberModal(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="office-primary-btn">
                    {editingMember ? "Save Changes" : "Create Member"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
