import { useState } from "react";
import {
  ArrowLeft,
  Copy,
  Check,
  Users,
  BookOpen,
  Megaphone,
  Download,
} from "lucide-react";
import { downloadReportPdf } from "../api/client";
import type { ClassroomCard } from "../schemas/classroom";
import { getBannerStyle, loadBannerMap } from "../utils/banners";
import { BannerShapes } from "./BannerShapes";

interface Props {
  classroom: ClassroomCard;
  onBack: () => void;
}

type DetailTab = "stream" | "classwork" | "people";

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .slice(0, 2)
    .join("");
}

export function ClassroomDetailPage({ classroom, onBack }: Props) {
  const [tab, setTab] = useState<DetailTab>("stream");
  const [copied, setCopied] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const banners = loadBannerMap();
  const { gradient, shape } = getBannerStyle(classroom.id, banners);

  function handleCopyCode() {
    navigator.clipboard.writeText(classroom.classCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleDownloadRosterPdf() {
    setReportError(null);
    setDownloadingPdf(true);
    try {
      await downloadReportPdf(
        `/api/classrooms/${classroom.id}/reports/roster.pdf`,
        `classroom-${classroom.id}-roster.pdf`
      );
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : "Could not download PDF report"
      );
    } finally {
      setDownloadingPdf(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-4 h-4" />
            Classes
          </button>

          <nav className="flex items-center gap-1 ml-2">
            {(
              [
                { id: "stream", label: "Stream", Icon: Megaphone },
                { id: "classwork", label: "Classwork", Icon: BookOpen },
                { id: "people", label: "People", Icon: Users },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                  tab === id
                    ? "border-[#0b57d0] text-[#0b57d0] dark:border-sky-400 dark:text-sky-400"
                    : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleDownloadRosterPdf}
          disabled={downloadingPdf}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
        >
          <Download className="w-4 h-4" />
          {downloadingPdf ? "Generating PDF..." : "PDF"}
        </button>
      </div>

      {reportError && (
        <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 text-sm text-red-700 dark:text-red-200">
          {reportError}
        </div>
      )}

      {/* Hero Banner */}
      <div
        className={`relative h-52 rounded-2xl overflow-hidden bg-gradient-to-br ${gradient} p-6 flex flex-col justify-end shadow-sm`}
      >
        <BannerShapes shape={shape} />
        <div className="relative z-10 pr-20">
          <span className="inline-block text-[11px] uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-black/25 text-white/90 mb-2">
            {classroom.role === "TEACHING" ? "Teaching" : "Enrolled"}
          </span>
          <h1 className="text-3xl font-medium text-white truncate">
            {classroom.name}
          </h1>
          <p className="text-sm text-white/90 mt-1">
            {[classroom.section, classroom.subject, classroom.room]
              .filter(Boolean)
              .join(" • ") || "Classroom overview"}
          </p>
        </div>

        <div
          className="absolute z-10 right-6 bottom-5 w-16 h-16 rounded-full bg-slate-900/80 border-2 border-white/80 text-white font-semibold flex items-center justify-center shadow-md select-none"
          title={classroom.teacherName}
        >
          {getInitials(classroom.teacherName)}
        </div>
      </div>

      {/* Main Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Left Info Rail */}
        <aside className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Class code
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-lg font-semibold text-[#0b57d0] dark:text-sky-400">
                {classroom.classCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                title="Copy class code"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2 text-sm">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Details
            </div>
            <div>
              <span className="text-slate-500 dark:text-slate-400">
                Teacher:{" "}
              </span>
              <span className="font-medium">{classroom.teacherName}</span>
            </div>
            {classroom.section && (
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Section:{" "}
                </span>
                {classroom.section}
              </div>
            )}
            {classroom.subject && (
              <div>
                <span className="text-slate-500 dark:text-slate-400">
                  Subject:{" "}
                </span>
                {classroom.subject}
              </div>
            )}
            {classroom.room && (
              <div>
                <span className="text-slate-500 dark:text-slate-400">Room: </span>
                {classroom.room}
              </div>
            )}
          </div>
        </aside>

        {/* Right Tab Content */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6">
          {tab === "stream" && (
            <div className="space-y-4">
              <h2 className="text-base font-medium">Class Stream</h2>
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
                No announcements posted yet. Share code{" "}
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {classroom.classCode}
                </span>{" "}
                so students can join.
              </div>
            </div>
          )}

          {tab === "classwork" && (
            <div className="space-y-2">
              <h2 className="text-base font-medium">Classwork</h2>
              <p className="text-sm text-slate-500">
                Assignments and materials for {classroom.name} will appear here.
              </p>
            </div>
          )}

          {tab === "people" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <h2 className="text-sm font-semibold text-[#0b57d0] dark:text-sky-400">
                  Teachers
                </h2>
                <button
                  type="button"
                  onClick={handleDownloadRosterPdf}
                  disabled={downloadingPdf}
                  className="text-xs font-medium text-[#0b57d0] dark:text-sky-400 hover:underline disabled:opacity-50"
                >
                  {downloadingPdf ? "Generating..." : "Export PDF"}
                </button>
              </div>
              <div className="flex items-center gap-3 py-3">
                <div className="w-9 h-9 rounded-full bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center">
                  {getInitials(classroom.teacherName)}
                </div>
                <span className="text-sm font-medium">
                  {classroom.teacherName}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}