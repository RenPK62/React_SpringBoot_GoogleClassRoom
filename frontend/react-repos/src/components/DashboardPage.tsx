import { useEffect, useState, type FormEvent } from "react";
import {
  Menu,
  Plus,
  Copy,
  Check,
  LogOut,
  Home,
  Calendar,
  GraduationCap,
  BookOpen,
  ClipboardList,
  Archive,
  Settings,
  ChevronDown,
  FolderOpen,
  TrendingUp,
  MoreVertical,
  Sun,
  Moon,
  ClipboardCheck,
} from "lucide-react";
import { apiFetch } from "../api/client";
import {
  classroomCardSchema,
  createClassroomSchema,
  dashboardResponseSchema,
  joinClassroomSchema,
  type ClassroomCard,
  type DashboardData,
} from "../schemas/classroom";
import {
  assignRandomBanner,
  getBannerStyle,
  loadBannerMap,
} from "../utils/banners";
import { BannerShapes } from "./BannerShapes";
import { ClassroomDetailPage } from "./ClassroomDetailPage";

interface Props {
  user: { name: string; email: string };
  onLogout: () => void;
}

type RoleTab = "teaching" | "enrolled";
type NavSection = "home" | "calendar" | "todo" | "archived" | "settings";

const UI_THEME_KEY = "classroom_ui_theme";

const SIDEBAR_BADGE_COLORS = [
  "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
  "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
];

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
}

function getBadgeLetter(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

function getSidebarBadgeStyle(
  classroomId: number,
  banners: ReturnType<typeof loadBannerMap>
) {
  const colorId = banners[classroomId]?.colorId;
  const mapById: Record<string, string> = {
    forest: SIDEBAR_BADGE_COLORS[2],
    cobalt: SIDEBAR_BADGE_COLORS[1],
    crimson: SIDEBAR_BADGE_COLORS[4],
    amber: SIDEBAR_BADGE_COLORS[0],
    violet: SIDEBAR_BADGE_COLORS[3],
    cyan: SIDEBAR_BADGE_COLORS[5],
  };
  if (colorId && mapById[colorId]) return mapById[colorId];
  return SIDEBAR_BADGE_COLORS[classroomId % SIDEBAR_BADGE_COLORS.length];
}

export function DashboardPage({ user, onLogout }: Props) {
  const [data, setData] = useState<DashboardData>({ teaching: [], enrolled: [] });
  const [banners, setBanners] = useState(() => loadBannerMap());
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(UI_THEME_KEY);
    return saved ? saved === "dark" : false;
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState<NavSection>("home");
  const [roleTab, setRoleTab] = useState<RoleTab>("teaching");
  const [teachingOpen, setTeachingOpen] = useState(true);
  const [enrolledOpen, setEnrolledOpen] = useState(true);
  const [selectedClass, setSelectedClass] = useState<ClassroomCard | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [cardMenuId, setCardMenuId] = useState<number | null>(null);
  const [modal, setModal] = useState<"create" | "join" | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [section, setSection] = useState("");
  const [subject, setSubject] = useState("");
  const [room, setRoom] = useState("");
  const [classCode, setClassCode] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem(UI_THEME_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  useEffect(() => {
    apiFetch("/api/classrooms/dashboard", dashboardResponseSchema)
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = createClassroomSchema.safeParse({ name, section, subject, room });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid class details");
      return;
    }
    try {
      const created = await apiFetch("/api/classrooms", classroomCardSchema, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setBanners(assignRandomBanner(created.id));
      setData((prev) => ({ ...prev, teaching: [created, ...prev.teaching] }));
      setRoleTab("teaching");
      setSelectedClass(null);
      setName("");
      setSection("");
      setSubject("");
      setRoom("");
      setModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create classroom");
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const parsed = joinClassroomSchema.safeParse({ classCode });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid class code");
      return;
    }
    try {
      const joined = await apiFetch("/api/classrooms/join", classroomCardSchema, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setData((prev) => ({ ...prev, enrolled: [joined, ...prev.enrolled] }));
      setRoleTab("enrolled");
      setSelectedClass(null);
      setClassCode("");
      setModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join classroom");
    }
  }

  function copyCode(card: ClassroomCard) {
    navigator.clipboard.writeText(card.classCode);
    setCopiedId(card.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  function openClassroom(card: ClassroomCard) {
    setSelectedClass(card);
    setActiveNav("home");
    setCardMenuId(null);
  }

  const renderSidebarClassItem = (c: ClassroomCard) => {
    const isSelected = selectedClass?.id === c.id;
    return (
      <button
        key={c.id}
        type="button"
        onClick={() => openClassroom(c)}
        className={`w-full flex items-center gap-3.5 px-4 py-2 rounded-r-full text-left transition-colors ${
          isSelected
            ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200"
            : "hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
        }`}
      >
        <span
          className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-medium select-none ${getSidebarBadgeStyle(
            c.id,
            banners
          )}`}
        >
          {getBadgeLetter(c.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium text-slate-800 dark:text-slate-100 truncate leading-tight">
            {c.name}
          </span>
          {c.section && (
            <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">
              {c.section}
            </span>
          )}
        </span>
      </button>
    );
  };

  const visibleClasses = roleTab === "teaching" ? data.teaching : data.enrolled;

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-4 h-16">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setActiveNav("home");
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-md bg-emerald-600 flex items-center justify-center text-white shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-[21px] font-normal tracking-tight text-slate-800 dark:text-slate-100">
              Classroom
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 relative">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
            aria-label="Create or join classroom"
          >
            <Plus className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-44 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg z-30">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setModal("create");
                  setMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Create class
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setModal("join");
                  setMenuOpen(false);
                }}
                className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Join class
              </button>
            </div>
          )}

          <div
            className="hidden sm:flex items-center justify-center w-8 h-8 rounded-full bg-emerald-700 text-xs font-semibold text-white ml-1"
            title={`${user.name} (${user.email})`}
          >
            {getInitials(user.name)}
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Sidebar */}
        <aside
          className={`shrink-0 bg-[#f4f6f9] dark:bg-slate-950 pt-3 pr-3 space-y-1 transition-all duration-200 ${
            sidebarOpen ? "w-64" : "w-16"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setActiveNav("home");
            }}
            className={`w-full flex items-center gap-4 px-5 py-3 rounded-r-full text-sm font-medium transition-colors ${
              activeNav === "home" && !selectedClass
                ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Home</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setActiveNav("calendar");
            }}
            className={`w-full flex items-center gap-4 px-5 py-3 rounded-r-full text-sm transition-colors ${
              activeNav === "calendar"
                ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200 font-medium"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
            }`}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Calendar</span>}
          </button>

          {/* Teaching Accordion */}
          {sidebarOpen && (
            <div className="pt-1 space-y-0.5">
              <button
                type="button"
                onClick={() => setTeachingOpen((o) => !o)}
                className="w-full flex items-center justify-between px-5 py-3 rounded-r-full text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
              >
                <span className="flex items-center gap-4">
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>Teaching</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${teachingOpen ? "rotate-180" : ""}`}
                />
              </button>
              {teachingOpen && (
                <div className="space-y-0.5 py-0.5">
                  {data.teaching.map(renderSidebarClassItem)}
                </div>
              )}
            </div>
          )}

          {/* Enrolled Accordion */}
          {sidebarOpen && (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setEnrolledOpen((o) => !o);
                  setRoleTab("enrolled");
                  setSelectedClass(null);
                  setActiveNav("home");
                }}
                className={`w-full flex items-center justify-between px-5 py-3 rounded-r-full text-sm transition-colors ${
                  roleTab === "enrolled" && activeNav === "home" && !selectedClass
                    ? "text-slate-900 dark:text-slate-100 font-medium"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
                }`}
              >
                <span className="flex items-center gap-4">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Enrolled</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${enrolledOpen ? "rotate-180" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedClass(null);
                  setActiveNav("todo");
                }}
                className={`w-full flex items-center gap-4 px-5 py-2.5 rounded-r-full text-sm transition-colors ${
                  activeNav === "todo"
                    ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200 font-medium"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
                }`}
              >
                <ClipboardList className="w-4 h-4 shrink-0" />
                <span>To-do</span>
              </button>

              {enrolledOpen && (
                <div className="space-y-0.5 py-0.5">
                  {data.enrolled.map(renderSidebarClassItem)}
                </div>
              )}
            </div>
          )}

          <div className="my-2 border-t border-slate-200 dark:border-slate-800" />

          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setActiveNav("archived");
            }}
            className="w-full flex items-center gap-4 px-5 py-3 rounded-r-full text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
          >
            <Archive className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Archived classes</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedClass(null);
              setActiveNav("settings");
            }}
            className="w-full flex items-center gap-4 px-5 py-3 rounded-r-full text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/70"
          >
            <Settings className="w-4 h-4 shrink-0" />
            {sidebarOpen && <span>Settings</span>}
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 px-6 py-5 max-w-[1280px] w-full space-y-5">
          {error && (
            <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm text-red-700 dark:text-red-200">
              {error}
            </div>
          )}

          {selectedClass ? (
            <ClassroomDetailPage
              classroom={selectedClass}
              onBack={() => setSelectedClass(null)}
            />
          ) : (
            <>
              {/* Segmented Teaching / Enrolled Pills */}
              <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setRoleTab("teaching")}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                    roleTab === "teaching"
                      ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {roleTab === "teaching" && <Check className="w-4 h-4" />}
                  <GraduationCap className="w-4 h-4" />
                  Teaching
                </button>
                <button
                  type="button"
                  onClick={() => setRoleTab("enrolled")}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border-l border-slate-300 dark:border-slate-700 transition-colors ${
                    roleTab === "enrolled"
                      ? "bg-[#c2e7ff] dark:bg-sky-950 text-[#001d35] dark:text-sky-200"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {roleTab === "enrolled" && <Check className="w-4 h-4" />}
                  <BookOpen className="w-4 h-4" />
                  Enrolled
                </button>
              </div>

              {/* Recently Due Card */}
              <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-[20px] font-normal text-slate-800 dark:text-slate-100">
                    Recently due
                  </h2>
                  <span className="text-sm font-medium text-[#0b57d0] dark:text-sky-400">
                    View work in progress
                  </span>
                </div>

                <div className="py-6 flex flex-col items-center justify-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 text-slate-700 dark:text-slate-300">
                    <ClipboardCheck className="w-8 h-8" />
                  </div>
                  <p className="text-base font-medium text-slate-800 dark:text-slate-200">
                    No recent assignments to review
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    See assignments from the past 7 days that need review
                  </p>
                </div>
              </section>

              {/* Classes Card */}
              <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[20px] font-normal text-slate-800 dark:text-slate-100">
                    Classes
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setModal(roleTab === "teaching" ? "create" : "join");
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0b57d0] dark:text-sky-400 hover:underline"
                  >
                    <Plus className="w-4 h-4" />
                    {roleTab === "teaching" ? "Add class" : "Join class"}
                  </button>
                </div>

                {visibleClasses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 py-10 text-center text-sm text-slate-500">
                    No {roleTab} classes yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleClasses.map((card) => {
                      const { gradient, shape } = getBannerStyle(card.id, banners);
                      return (
                        <article
                          key={card.id}
                          className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col relative"
                        >
                          <div
                            onClick={() => openClassroom(card)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openClassroom(card);
                              }
                            }}
                            className={`relative h-28 p-4 bg-gradient-to-br ${gradient} flex flex-col justify-between cursor-pointer text-left`}
                          >
                            <BannerShapes shape={shape} />
                            <div className="relative z-10 pr-12">
                              <h3 className="text-lg font-medium text-white truncate hover:underline">
                                {card.name}
                              </h3>
                              <p className="text-sm text-white/90 truncate">
                                {card.section || "No section"}
                              </p>
                            </div>
                            <p className="relative z-10 text-xs text-white/80 truncate">
                              {card.teacherName}
                            </p>
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1 min-h-[2.25rem]">
                              {card.subject && <div>Subject: {card.subject}</div>}
                              {card.room && <div>Room: {card.room}</div>}
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                              <button
                                type="button"
                                onClick={() => copyCode(card)}
                                className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                              >
                                {copiedId === card.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                {card.classCode}
                              </button>

                              <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400 relative">
                                <button
                                  type="button"
                                  onClick={() => openClassroom(card)}
                                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                                  title="Open work"
                                >
                                  <TrendingUp className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openClassroom(card)}
                                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                                  title="Open folder"
                                >
                                  <FolderOpen className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCardMenuId((id) => (id === card.id ? null : card.id))
                                  }
                                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800"
                                  title="More options"
                                >
                                  <MoreVertical className="w-4 h-4" />
                                </button>

                                {cardMenuId === card.id && (
                                  <div className="absolute right-0 bottom-9 w-40 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg z-20">
                                    <button
                                      type="button"
                                      onClick={() => openClassroom(card)}
                                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      Open class
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        copyCode(card);
                                        setCardMenuId(null);
                                      }}
                                      className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                      Copy class code
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Create / Join Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-30">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-medium">
              {modal === "create" ? "Create class" : "Join class"}
            </h3>

            {modal === "create" ? (
              <form onSubmit={handleCreate} className="space-y-3">
                <input
                  placeholder="Class name (required)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Section"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Room"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  className="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm rounded-lg bg-[#0b57d0] hover:bg-blue-700 text-white font-medium"
                  >
                    Create
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoin} className="space-y-3">
                <input
                  placeholder="Class code (e.g. a1b2c3d)"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  className="w-full rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm rounded-lg bg-[#0b57d0] hover:bg-blue-700 text-white font-medium"
                  >
                    Join
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}