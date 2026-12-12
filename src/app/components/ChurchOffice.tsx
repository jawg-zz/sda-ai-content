"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import type { Member, StewardshipEntry, SabbathSchoolClass, QuarterlyReportData, Role } from "@/lib/office-types";
import { WRITE_PERMISSIONS, ROLES } from "@/lib/office-types";
export type { Member, StewardshipEntry, SabbathSchoolClass, QuarterlyReportData } from "@/lib/office-types";
type Perms = (typeof WRITE_PERMISSIONS)[Role];

interface ChurchOfficeProps {
  onClose?: () => void;
}

// DEMO-ONLY accounts for trying each office role from the sign-in screen.
// These credentials are intentionally visible in the client bundle —
// REMOVE this block (and the accounts on the server) before real use.
// Admin is omitted: there is no demo-safe admin password.
const DEMO_ACCOUNTS: { role: string; email: string; password: string }[] = [
  { role: "Pastor", email: "pastor@sda.spidmax.win", password: "Pastor#SDA2026" },
  { role: "Clerk", email: "clerk@sda.spidmax.win", password: "Clerk#SDA2026" },
  { role: "Treasurer", email: "treasurer@sda.spidmax.win", password: "Treasurer#SDA2026" },
  { role: "Elder", email: "elder@sda.spidmax.win", password: "Elder#SDA2026" },
  { role: "Member", email: "member@sda.spidmax.win", password: "Member#SDA2026" },
];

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

  // --- Server-backed auth + persistence (Phase 3) ---
  const [sessionUser, setSessionUser] = useState<{ id: string; email: string; name: string; role: Role; bootstrapDevFallback?: boolean } | null>(null);
  const [permissions, setPermissions] = useState<Perms>(WRITE_PERMISSIONS.member);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const loginPasswordRef = useRef<HTMLInputElement | null>(null);
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [officeError, setOfficeError] = useState("");
  const [nuEmail, setNuEmail] = useState("");
  const [nuName, setNuName] = useState("");
  const [nuPassword, setNuPassword] = useState("");
  const [nuRole, setNuRole] = useState<Role>("member");
  const [nuMsg, setNuMsg] = useState("");
  const [pushTitle, setPushTitle] = useState("");
  const [pushBody, setPushBody] = useState("");
  const [pushUrl, setPushUrl] = useState("/");
  const [pushMsg, setPushMsg] = useState("");
  const [pushBusy, setPushBusy] = useState(false);
  const ssTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quarterlyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const api = async (path: string, opts?: RequestInit) => {
    const res = await fetch(path, { credentials: "same-origin", headers: { "Content-Type": "application/json" }, ...opts });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  };

  const loadData = async () => {
    const data = await api("/api/office/data");
    setMembers(data.members || []);
    setStewardship(data.stewardship || []);
    setSsClasses(data.ssClasses || []);
    if (data.quarterly) setQuarterly(data.quarterly);
  };

  useEffect(() => {
    (async () => {
      try {
        const me = await api("/api/office/auth/me");
        setSessionUser(me.user);
        setPermissions(me.permissions || WRITE_PERMISSIONS[me.user.role as Role]);
        await loadData();
      } catch { setSessionUser(null); }
      finally { setAuthChecked(true); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      const data = await api("/api/office/auth/login", { method: "POST", body: JSON.stringify({ email: loginEmail, password: loginPassword }) });
      setSessionUser(data.user);
      setPermissions(WRITE_PERMISSIONS[data.user.role as Role]);
      setLoginPassword("");
      await loadData();
    } catch (err) { setLoginError(err instanceof Error ? err.message : "Login failed"); }
  };

  const handleLogout = async () => {
    try { await api("/api/office/auth/logout", { method: "POST" }); } catch { /* clear locally anyway */ }
    setSessionUser(null);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setNuMsg("");
    try {
      await api("/api/office/users", { method: "POST", body: JSON.stringify({ email: nuEmail, name: nuName, password: nuPassword, role: nuRole }) });
      setNuMsg(`Created ${nuEmail} (${nuRole})`);
      setNuEmail(""); setNuName(""); setNuPassword("");
    } catch (err) { setNuMsg(err instanceof Error ? err.message : "Failed to create user"); }
  };

  const handleSendPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setPushMsg("");
    setPushBusy(true);
    try {
      const data = await api("/api/push/send", { method: "POST", body: JSON.stringify({ title: pushTitle, body: pushBody, url: pushUrl }) });
      setPushMsg(`Sent to ${data.sent} of ${data.total} subscriber(s) · ${data.failed} failed${data.pruned ? ` · ${data.pruned} stale removed` : ""}`);
      setPushTitle("");
      setPushBody("");
    } catch (err) { setPushMsg(err instanceof Error ? err.message : "Push send failed"); }
    finally { setPushBusy(false); }
  };

  const persistSS = (classes: SabbathSchoolClass[]) =>
    api("/api/office/ss", { method: "PUT", body: JSON.stringify({ classes }) })
      .then((d) => setSsClasses(d.ssClasses))
      .catch((err) => setOfficeError(err instanceof Error ? err.message : "SS save failed"));

  const saveSSClasses = (classes: SabbathSchoolClass[]) => {
    setSsClasses(classes);
    if (ssTimer.current) clearTimeout(ssTimer.current);
    ssTimer.current = setTimeout(() => { void persistSS(classes); }, 600);
  };

  const saveQuarterly = (rep: QuarterlyReportData) => {
    setQuarterly(rep);
    if (quarterlyTimer.current) clearTimeout(quarterlyTimer.current);
    quarterlyTimer.current = setTimeout(() => {
      api("/api/office/quarterly", { method: "PUT", body: JSON.stringify({ quarterly: rep }) })
        .catch((err) => setOfficeError(err instanceof Error ? err.message : "Quarterly save failed"));
    }, 600);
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

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim() || !sessionUser) return;
    const member: Member = editingMember
      ? { ...editingMember, fullName: mName.trim(), phone: mPhone.trim(), email: mEmail.trim(), baptismDate: mBaptism, status: mStatus, district: mDistrict, ssUnit: mUnit }
      : { id: `mem-${Date.now()}`, membershipId: `ACMS-KE-${Math.floor(10000 + Math.random() * 90000)}`, fullName: mName.trim(), phone: mPhone.trim(), email: mEmail.trim(), baptismDate: mBaptism || new Date().toISOString().split("T")[0], status: mStatus, district: mDistrict, ssUnit: mUnit };
    try {
      const data = await api("/api/office/members", { method: "POST", body: JSON.stringify({ member }) });
      setMembers(data.members);
      setShowMemberModal(false);
    } catch (err) { setOfficeError(err instanceof Error ? err.message : "Save failed"); }
  };

  const handleDeleteMember = async (id: string) => {
    if (confirm("Are you sure you want to delete this church member record?")) {
      try { const data = await api(`/api/office/members?id=${encodeURIComponent(id)}`, { method: "DELETE" }); setMembers(data.members); }
      catch (err) { setOfficeError(err instanceof Error ? err.message : "Delete failed"); }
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
  const handleAddStewardship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sMemberId) { alert("Please select a church member."); return; }
    const member = members.find((m) => m.id === sMemberId);
    const entry: StewardshipEntry = {
      id: `t-${Date.now()}`, memberId: sMemberId, memberName: member ? member.fullName : "General Member",
      date: sDate, tithe: parseFloat(sTithe) || 0, combinedOffering: parseFloat(sCombined) || 0,
      localBudget: parseFloat(sLocal) || 0, campMeeting: parseFloat(sCamp) || 0, paymentMethod: sMethod,
      receiptNumber: `SDA-REC-${Math.floor(1000 + Math.random() * 9000)}`
    };
    try {
      const data = await api("/api/office/stewardship", { method: "POST", body: JSON.stringify({ entry }) });
      setStewardship(data.stewardship);
      setSTithe(""); setSCombined(""); setSLocal(""); setSCamp("");
    } catch (err) { setOfficeError(err instanceof Error ? err.message : "Post failed"); }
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
    if (ssTimer.current) clearTimeout(ssTimer.current);
    void persistSS(ssClasses);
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

  if (!sessionUser) {
    return (
      <div className="church-office-modal" role="dialog" aria-label="Church Office sign in">
        <div className="office-container">
          <div className="office-header">
            <div className="office-title-wrap">
              <span className="office-badge-icon">🏛️</span>
              <div>
                <div className="office-subheading">Seventh-day Adventist Church Office</div>
                <h2 className="office-title">Sign in to the Church Office</h2>
              </div>
            </div>
            <button type="button" className="clear-btn" onClick={onClose} aria-label="Close office">✕</button>
          </div>
          {!authChecked ? <p className="office-empty-cell">Checking session…</p> : (
            <form onSubmit={handleLogin} style={{ display: "grid", gap: 12, maxWidth: 420, margin: "24px auto" }}>
              <input type="email" required placeholder="Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="office-input" aria-label="Email" />
              <input ref={loginPasswordRef} type="password" required placeholder="Password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className="office-input" aria-label="Password" />
              {loginError && <div className="office-empty-cell">{loginError}</div>}
              <button type="submit" className="office-primary-btn">Sign in</button>
            </form>
          )}
          {/* Demo accounts: prefill only (no auto-submit). DEMO-ONLY credentials —
              visible in the client bundle by design; REMOVE before real use.
              Admin is intentionally omitted (no demo-safe admin password). */}
          {authChecked && (
          <section aria-label="Demo accounts" style={{ maxWidth: 420, margin: "0 auto 24px", border: "2px dashed #b08a2e", borderRadius: 12, padding: 14, display: "grid", gap: 10, background: "#fdf6e3" }}>
            <div style={{ fontWeight: 700 }}>🧪 Demo accounts</div>
            <p style={{ margin: 0, fontSize: 13 }}>Demo accounts for trying each role — remove before real use.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  className="office-secondary-btn"
                  onClick={() => {
                    setLoginEmail(acct.email);
                    setLoginPassword(acct.password);
                    setLoginError("");
                    loginPasswordRef.current?.focus();
                  }}
                >
                  {acct.role}
                </button>
              ))}
            </div>
            <p style={{ margin: 0, fontSize: 12, opacity: 0.8 }}>Click a role to prefill the sign-in form, then press Sign in.</p>
          </section>
          )}
        </div>
      </div>
    );
  }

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

        <div className="office-panel-toolbar" style={{ alignItems: "center" }}>
          <span>Signed in as <strong>{sessionUser.name}</strong> ({sessionUser.email}) · role: <strong>{sessionUser.role}</strong>{sessionUser.bootstrapDevFallback ? " · ⚠️ DEV-FALLBACK ADMIN — change CHURCH_ADMIN_PASSWORD in Dokploy!" : ""}</span>
          <button type="button" className="office-secondary-btn" onClick={handleLogout}>Log out</button>
        </div>
        {officeError && <div className="office-empty-cell">⚠️ {officeError} <button type="button" className="clear-btn" onClick={() => setOfficeError("")}>✕</button></div>}
        {permissions.users && (
          <form onSubmit={handleCreateUser} className="office-panel-toolbar" aria-label="Create office user">
            <input type="text" placeholder="Name" value={nuName} onChange={(e) => setNuName(e.target.value)} className="office-input" />
            <input type="email" required placeholder="Email" value={nuEmail} onChange={(e) => setNuEmail(e.target.value)} className="office-input" />
            <input type="password" required minLength={8} placeholder="Password (8+)" value={nuPassword} onChange={(e) => setNuPassword(e.target.value)} className="office-input" />
            <select value={nuRole} onChange={(e) => setNuRole(e.target.value as Role)} className="office-select">{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
            <button type="submit" className="office-secondary-btn">+ Create user</button>
            {nuMsg && <span>{nuMsg}</span>}
          </form>
        )}

        {permissions.push && (
          <form onSubmit={handleSendPush} className="office-panel-toolbar" aria-label="Send push announcement">
            <span aria-hidden="true">🔔</span>
            <input type="text" required maxLength={200} placeholder="Announcement title" value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} className="office-input" aria-label="Push title" />
            <input type="text" required maxLength={1000} placeholder="Message (e.g. Sabbath service reminder)" value={pushBody} onChange={(e) => setPushBody(e.target.value)} className="office-input" aria-label="Push message" />
            <input type="text" placeholder="Link path (optional, e.g. /)" value={pushUrl} onChange={(e) => setPushUrl(e.target.value)} className="office-input" aria-label="Push link path" />
            <button type="submit" className="office-secondary-btn" disabled={pushBusy}>{pushBusy ? "Sending…" : "Send announcement"}</button>
            {pushMsg && <span>{pushMsg}</span>}
          </form>
        )}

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
                  {permissions.members && (
                  <button type="button" className="office-primary-btn" onClick={openNewMemberModal}>
                    + Add Member
                  </button>)}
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
                                disabled={!permissions.members}
                                onClick={() => openEditMemberModal(m)}
                                title="Edit member"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                className="office-table-action-btn delete"
                                disabled={!permissions.members}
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
                    <button type="submit" disabled={!permissions.stewardship} className="office-primary-btn full-width">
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
                  {ssSavedNotice && <span className="saved-badge">✓ Saved to server</span>}
                  <button type="button" disabled={!permissions.ss} className="office-primary-btn" onClick={handleSaveSSReport}>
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
                            disabled={!permissions.ss}
                            onClick={() => handleUpdateSSCounter(cls.id, "attendanceCount", -1)}
                          >
                            -
                          </button>
                          <span className="counter-value">{cls.attendanceCount}</span>
                          <button
                            type="button"
                            className="step-btn"
                            disabled={!permissions.ss}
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
                            disabled={!permissions.ss}
                            onClick={() => handleUpdateSSCounter(cls.id, "dailyStudyCount", -1)}
                          >
                            -
                          </button>
                          <span className="counter-value">{cls.dailyStudyCount}</span>
                          <button
                            type="button"
                            className="step-btn"
                            disabled={!permissions.ss}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
                          disabled={!permissions.quarterly}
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
