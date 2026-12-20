"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStudentData } from "./StudentContext";

type AccountModal = "overview" | "settings" | "support" | null;

function getInitials(name: string, fallback: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export default function StudentNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, loading } = useStudentData();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<AccountModal>(null);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Prototype settings preferences
  const [soundEffects, setSoundEffects] = useState(true);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [dailyReminders, setDailyReminders] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    }

    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileOpen(false);
        setActiveModal(null);
        setConfirmSignOut(false);
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  async function handleConfirmLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login/student");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const instituteName = data?.student.instituteName || "DeutschAI Portal";
  const instituteMark =
    instituteName === "Independent"
      ? "DE"
      : getInitials(instituteName, "DE");

  const studentName = data?.student.name || (loading ? "Loading..." : "Student");
  const studentEmail = data?.student.email || "student@portal.edu";
  const avatarInitials = getInitials(studentName, "ST");

  const streak = data?.stats.streak ?? 0;
  const totalXp = data?.stats.totalXp ?? 0;
  const tokens = data?.stats.tokens ?? 0;

  const navItems = [
    { label: "Practice Hub", href: "/students", active: pathname === "/students" },
    {
      label: "My Institute",
      href: "/students/institute",
      active: pathname.startsWith("/students/institute"),
    },
    {
      label: "Performance",
      href: "/students/performance",
      active: pathname.startsWith("/students/performance"),
    },
  ];

  return (
    <>
      <header className="st-navbar">
        <div className="st-navbar-inner">
          {/* LEFT: Institute Logo + Institute Name */}
          <Link href="/students" className="st-brand">
            <div className="st-brand-mark">{instituteMark}</div>
            <div className="st-brand-copy">
              <span className="st-brand-name">{instituteName}</span>
              <span className="st-brand-sub">
                {data?.student.batchName
                  ? `${data.student.batchName} · ${data.student.targetLevel}`
                  : "German Exam Portal"}
              </span>
            </div>
          </Link>

          {/* CENTER: 3-Tab Pill Switcher */}
          <nav className="st-nav-pills" aria-label="Student portal navigation">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`st-nav-pill ${item.active ? "active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* RIGHT: Streak, XP, Tokens, Bell, Profile */}
          <div className="st-nav-right">
            <div className="st-stat-pills">
              <div className="st-stat-pill streak" title="Current Study Streak">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z"
                  />
                </svg>
                <span>{streak}d</span>
              </div>

              <div className="st-stat-pill xp" title="Total Experience Points">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                  />
                </svg>
                <span>{totalXp.toLocaleString()} XP</span>
              </div>

              <div className="st-stat-pill tokens" title="Available AI Exam Tokens">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 5.625c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125"
                  />
                </svg>
                <span>{tokens.toLocaleString()}</span>
              </div>
            </div>

            {/* Notification Bell */}
            <div className="st-dropdown-wrap" ref={notifRef}>
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className={`st-icon-btn ${notifOpen ? "open" : ""}`}
              >
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                  />
                </svg>
              </button>

              {notifOpen && (
                <div className="st-popover st-notif-popover">
                  <div className="st-popover-head">
                    <span>Notifications</span>
                    <span className="st-popover-tag">Inbox</span>
                  </div>
                  <div className="st-notif-empty">
                    <div className="st-notif-empty-icon">
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    <p className="st-notif-empty-title">All caught up</p>
                    <p className="st-notif-empty-desc">
                      Batch updates, feedback, and exam schedules will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Trigger + Dropdown */}
            <div className="st-dropdown-wrap" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className={`st-profile-trigger ${profileOpen ? "open" : ""}`}
              >
                <div className="st-avatar">
                  {data?.student.avatar ? (
                    <img src={data.student.avatar} alt={studentName} className="st-avatar-img" />
                  ) : (
                    <span>{avatarInitials}</span>
                  )}
                </div>
                <span className="st-profile-name">{studentName}</span>
                <svg
                  className={`st-chevron ${profileOpen ? "rotated" : ""}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {profileOpen && (
                <div className="st-popover st-profile-popover">
                  <div className="st-profile-header">
                    <div className="st-profile-header-name">{studentName}</div>
                    <div className="st-profile-header-email">{studentEmail}</div>
                  </div>

                  <div className="st-popover-divider" />

                  <div className="st-popover-section-label">Account</div>

                  <div className="st-menu-list">
                    <button
                      type="button"
                      className="st-menu-item"
                      onClick={() => {
                        setProfileOpen(false);
                        setActiveModal("overview");
                      }}
                    >
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
                        />
                      </svg>
                      <span>Overview</span>
                    </button>

                    <button
                      type="button"
                      className="st-menu-item"
                      onClick={() => {
                        setProfileOpen(false);
                        setActiveModal("settings");
                      }}
                    >
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      <span>Settings</span>
                    </button>

                    <button
                      type="button"
                      className="st-menu-item"
                      onClick={() => {
                        setProfileOpen(false);
                        setActiveModal("support");
                      }}
                    >
                      <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z"
                        />
                      </svg>
                      <span>Support</span>
                    </button>
                  </div>

                  <div className="st-popover-divider" />

                  <button
                    type="button"
                    className="st-menu-item danger"
                    onClick={() => {
                      setProfileOpen(false);
                      setConfirmSignOut(true);
                    }}
                  >
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                      />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ACCOUNT MODALS: OVERVIEW / SETTINGS / SUPPORT */}
      {activeModal && (
        <div className="st-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="st-modal-head">
              <div>
                <span className="st-modal-eyebrow">Account</span>
                <h2 className="st-modal-title">
                  {activeModal === "overview"
                    ? "Student Overview"
                    : activeModal === "settings"
                      ? "Theme & Preferences"
                      : "Help & Support"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
                className="st-modal-close"
              >
                ✕
              </button>
            </div>

            {activeModal === "overview" && (
              <div className="st-modal-body">
                <div className="st-overview-grid">
                  <div className="st-overview-tile">
                    <span className="st-tile-label">Available Tokens</span>
                    <span className="st-tile-val gold">{tokens.toLocaleString()}</span>
                    <span className="st-tile-sub">Used for live AI voice exams</span>
                  </div>
                  <div className="st-overview-tile">
                    <span className="st-tile-label">Total XP</span>
                    <span className="st-tile-val">{totalXp.toLocaleString()} XP</span>
                    <span className="st-tile-sub">
                      {data?.stats.completedCount ?? 0} completed sessions
                    </span>
                  </div>
                  <div className="st-overview-tile">
                    <span className="st-tile-label">Institute Rank</span>
                    <span className="st-tile-val gold">
                      #{data?.stats.instituteRank ?? 1}
                    </span>
                    <span className="st-tile-sub">
                      of {data?.stats.instituteTotal ?? 1} students
                    </span>
                  </div>
                  <div className="st-overview-tile">
                    <span className="st-tile-label">Batch Rank</span>
                    <span className="st-tile-val">
                      {data?.stats.batchRank ? `#${data.stats.batchRank}` : "—"}
                    </span>
                    <span className="st-tile-sub">
                      {data?.student.batchName || "General"} · {data?.student.targetLevel || "B1"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeModal === "settings" && (
              <div className="st-modal-body">
                <div className="st-settings-row">
                  <div>
                    <div className="st-settings-title">Portal Theme</div>
                    <div className="st-settings-desc">Obsidian Gold (Active)</div>
                  </div>
                  <span className="st-gold-badge">Champagne Gold</span>
                </div>

                <label className="st-settings-row clickable">
                  <div>
                    <div className="st-settings-title">Audio Feedback</div>
                    <div className="st-settings-desc">Play subtle cues in Article Sprint</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={soundEffects}
                    onChange={(e) => setSoundEffects(e.target.checked)}
                    className="st-toggle"
                  />
                </label>

                <label className="st-settings-row clickable">
                  <div>
                    <div className="st-settings-title">Auto-Pronounce German</div>
                    <div className="st-settings-desc">Speak cards and examples automatically</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => setAutoSpeak(e.target.checked)}
                    className="st-toggle"
                  />
                </label>

                <label className="st-settings-row clickable">
                  <div>
                    <div className="st-settings-title">Daily Study Reminder</div>
                    <div className="st-settings-desc">Keep your {streak}d streak active</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={dailyReminders}
                    onChange={(e) => setDailyReminders(e.target.checked)}
                    className="st-toggle"
                  />
                </label>
              </div>
            )}

            {activeModal === "support" && (
              <div className="st-modal-body">
                <div className="st-support-box">
                  <div className="st-support-title">Institute Coordinator</div>
                  <p className="st-support-desc">
                    Enrolled in <strong>{instituteName}</strong> ({data?.student.instituteCode || "—"}).
                    Reach out to your batch examiner for seat capacity, exam tokens, or schedule updates.
                  </p>
                </div>

                <div className="st-support-box">
                  <div className="st-support-title">Platform Support</div>
                  <p className="st-support-desc">
                    Experiencing microphone, audio, or login issues? Contact{" "}
                    <span className="st-gold-text">support@germanexam.ai</span>.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SIGN OUT CONFIRMATION MODAL */}
      {confirmSignOut && (
        <div
          className="st-modal-backdrop"
          onClick={() => !signingOut && setConfirmSignOut(false)}
        >
          <div className="st-modal st-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="st-confirm-icon">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                />
              </svg>
            </div>
            <h2 className="st-confirm-title">Sign Out</h2>
            <p className="st-confirm-desc">Are you sure you want to sign out?</p>
            <div className="st-confirm-actions">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setConfirmSignOut(false)}
                className="st-btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleConfirmLogout}
                className="st-btn-gold"
              >
                {signingOut ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
