import React, { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import {
  Briefcase, Users, CheckCircle2, Clock, Sparkles, ArrowUpRight, TrendingUp,
  Activity, Calendar, MapPin, Plus, BarChart3,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const STATUS_FLOW = ["pending", "review", "interview", "accepted", "rejected"];
const STATUS_COLORS = {
  pending: "#D9CFA9",
  review: "#A89968",
  interview: "#8C7E55",
  accepted: "#65824F",
  rejected: "#B05A4F",
};
const STATUS_LABELS = {
  pending: "Pending",
  review: "In Review",
  interview: "Interview",
  accepted: "Accepted",
  rejected: "Rejected",
};

function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const m = Math.floor(diffMs / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

function PipelineBar({ stats }) {
  const total = Math.max(
    1,
    STATUS_FLOW.reduce((acc, s) => acc + (stats[s] ?? 0), 0)
  );
  return (
    <div data-testid="pipeline-bar" className="space-y-3">
      {STATUS_FLOW.map((s) => {
        const v = stats[s] ?? 0;
        const pct = (v / total) * 100;
        return (
          <div key={s}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="uppercase tracking-[0.18em] font-semibold text-[#1F1F1F]">
                {STATUS_LABELS[s]}
              </span>
              <span className="font-mono text-[#525252]">
                {v} <span className="text-[#8A8A8A]">({Math.round(pct)}%)</span>
              </span>
            </div>
            <div className="h-2 bg-[#F0EDE3] overflow-hidden">
              <div
                className="h-full transition-all duration-700"
                style={{ width: `${pct}%`, backgroundColor: STATUS_COLORS[s] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MiniRing({ score, size = 56 }) {
  const pct = Math.max(0, Math.min(100, score || 0));
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const color = pct >= 75 ? "#65824F" : pct >= 50 ? "#A89968" : "#B05A4F";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#F0EDE3" strokeWidth="4" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="4"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-mono font-bold text-sm text-[#1F1F1F]">
        {pct}
      </div>
    </div>
  );
}

export default function AdminOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [allApps, setAllApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, a] = await Promise.all([
          apiClient.get("/admin/stats"),
          apiClient.get("/applications"),
        ]);
        setStats(s.data);
        setAllApps(a.data || []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const topAI = useMemo(
    () =>
      [...allApps]
        .filter((a) => a.ai_analysis?.score != null)
        .sort((x, y) => (y.ai_analysis.score || 0) - (x.ai_analysis.score || 0))
        .slice(0, 4),
    [allApps]
  );

  const aiCoverage = useMemo(() => {
    if (!allApps.length) return 0;
    const c = allApps.filter((a) => a.ai_analysis?.score != null).length;
    return Math.round((c / allApps.length) * 100);
  }, [allApps]);

  if (loading) {
    return <div className="text-[#525252] py-12">Loading overview…</div>;
  }
  if (!stats) {
    return <div className="text-[#525252] py-12">Unable to load overview.</div>;
  }

  const firstName = (user?.name || "Admin").split(" ")[0];
  const conversionPct = stats.total_applications
    ? Math.round(
        ((stats.applications_by_status.interview || 0) +
          (stats.applications_by_status.accepted || 0)) /
          stats.total_applications *
          100
      )
    : 0;

  return (
    <div data-testid="admin-overview" className="space-y-8 pb-12">
      {/* Greeting band */}
      <div className="relative overflow-hidden border border-[#E8E5DC] bg-gradient-to-br from-[#FAF9F6] via-white to-[#F5EFE2] p-8 lg:p-10">
        <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col lg:flex-row items-start lg:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2">
              Hiring control room
            </div>
            <h1 className="font-display text-3xl lg:text-5xl font-bold tracking-tight text-[#1F1F1F] leading-[1.05]">
              Selamat datang,
              <br />
              <span className="text-[#A89968]">{firstName}</span>
              <span className="text-[#8C6F3A]">.</span>
            </h1>
            <p className="text-sm text-[#525252] mt-3 max-w-xl leading-relaxed">
              {stats.open_jobs} lowongan terbuka · {stats.total_applications} pelamar masuk ·
              {" "}{aiCoverage}% sudah dianalisa AI · {conversionPct}% lolos ke tahap interview/accepted.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/jobs"
              data-testid="overview-create-job"
              className="inline-flex items-center gap-1.5 bg-[#A89968] hover:bg-[#8C7E55] text-white px-4 py-2.5 text-sm font-medium transition-colors"
            >
              <Plus size={14} /> New job
            </Link>
            <Link
              to="/admin/applications"
              data-testid="overview-go-applications"
              className="inline-flex items-center gap-1.5 bg-white border border-[#E8E5DC] hover:border-[#A89968] text-[#1F1F1F] px-4 py-2.5 text-sm font-medium transition-colors"
            >
              <Users size={14} /> Review applicants
            </Link>
          </div>
        </div>
      </div>

      {/* Headline stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E8E5DC] border border-[#E8E5DC]">
        {[
          { label: "Total Jobs", value: stats.total_jobs, icon: Briefcase, helper: `${stats.open_jobs} open` },
          { label: "Applications", value: stats.total_applications, icon: Users, helper: `${stats.applications_by_status?.pending ?? 0} pending` },
          { label: "AI Analyzed", value: `${aiCoverage}%`, icon: Sparkles, helper: `Claude Sonnet 4.5`, accent: true },
          { label: "Conversion", value: `${conversionPct}%`, icon: TrendingUp, helper: "interview + accepted" },
        ].map((s) => (
          <div
            key={s.label}
            data-testid={`stat-${s.label.toLowerCase().replace(/\s+/g, "-")}`}
            className="bg-white p-6 lg:p-7"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A8A8A]">
                {s.label}
              </div>
              <s.icon size={16} className={s.accent ? "text-[#8C6F3A]" : "text-[#A89968]"} />
            </div>
            <div className="font-display font-bold text-[40px] leading-none text-[#1F1F1F]">
              {s.value}
            </div>
            <div className="text-xs text-[#8A8A8A] mt-2">{s.helper}</div>
          </div>
        ))}
      </div>

      {/* Pipeline + Top AI */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 border border-[#E8E5DC] bg-white p-6 lg:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A8A8A]">
                Application pipeline
              </div>
              <h2 className="font-display text-xl font-bold text-[#1F1F1F] mt-1 flex items-center gap-2">
                <BarChart3 size={18} className="text-[#A89968]" /> Status distribution
              </h2>
            </div>
            <Link
              to="/admin/applications"
              className="text-xs text-[#A89968] hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <PipelineBar stats={stats.applications_by_status || {}} />
        </div>

        <div className="lg:col-span-2 border border-[#E8E5DC] bg-[#FAF9F6] p-6 lg:p-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8C6F3A]">
                AI top matches
              </div>
              <h2 className="font-display text-xl font-bold text-[#1F1F1F] mt-1 flex items-center gap-2">
                <Sparkles size={18} className="text-[#8C6F3A]" /> Highest scores
              </h2>
            </div>
          </div>
          {topAI.length === 0 ? (
            <div className="text-sm text-[#8A8A8A] py-8 text-center">
              Belum ada AI analysis. Klik "Run AI analysis" pada salah satu aplikasi.
            </div>
          ) : (
            <ol data-testid="top-ai-list" className="space-y-3">
              {topAI.map((a, i) => (
                <li key={a.id}>
                  <Link
                    to={`/admin/applications/${a.id}`}
                    data-testid={`top-ai-${a.id}`}
                    className="flex items-center gap-4 bg-white border border-[#E8E5DC] hover:border-[#A89968] p-3 transition-colors group"
                  >
                    <div className="text-[10px] font-mono font-bold text-[#8A8A8A] w-4">
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <MiniRing score={a.ai_analysis.score} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#1F1F1F] truncate group-hover:text-[#A89968]">
                        {a.full_name}
                      </div>
                      <div className="text-xs text-[#8A8A8A] truncate">
                        {a.job?.title}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-[#8C6F3A] mt-0.5">
                        {a.ai_analysis.recommendation}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div className="border border-[#E8E5DC] bg-white p-6 lg:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#8A8A8A]">
              Latest activity
            </div>
            <h2 className="font-display text-xl font-bold text-[#1F1F1F] mt-1 flex items-center gap-2">
              <Activity size={18} className="text-[#A89968]" /> Recent applications
            </h2>
          </div>
          <Link
            to="/admin/applications"
            className="text-xs text-[#A89968] hover:underline inline-flex items-center gap-1"
          >
            All applications <ArrowUpRight size={12} />
          </Link>
        </div>

        {stats.recent_applications?.length ? (
          <ul data-testid="recent-list" className="divide-y divide-[#E8E5DC]">
            {stats.recent_applications.map((a) => (
              <li key={a.id}>
                <Link
                  to={`/admin/applications/${a.id}`}
                  data-testid={`recent-app-${a.id}`}
                  className="flex items-center justify-between gap-4 py-4 group"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 bg-[#F5EFE2] text-[#8C6F3A] flex items-center justify-center font-display font-bold shrink-0">
                      {(a.full_name || "?").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1F1F1F] truncate group-hover:text-[#A89968]">
                        {a.full_name}
                      </div>
                      <div className="text-xs text-[#8A8A8A] truncate flex items-center gap-2 mt-0.5">
                        <Briefcase size={11} /> {a.job?.title}
                        <span className="text-[#E8E5DC]">·</span>
                        <Calendar size={11} /> {timeAgo(a.applied_at)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <StatusBadge status={a.status} />
                    <ArrowUpRight size={14} className="text-[#8A8A8A] group-hover:text-[#A89968]" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-sm text-[#8A8A8A] py-8 text-center">No applications yet.</div>
        )}
      </div>
    </div>
  );
}
