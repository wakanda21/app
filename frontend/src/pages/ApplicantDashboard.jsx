import React, { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import StatusBadge from "@/components/StatusBadge";
import {
  Briefcase, MapPin, Calendar, Sparkles, ArrowUpRight, FileText,
  CheckCircle2, Clock, Hourglass, XCircle, Award,
} from "lucide-react";

const STAGES = [
  { key: "pending", label: "Pending", icon: Hourglass },
  { key: "review", label: "In Review", icon: Clock },
  { key: "interview", label: "Interview", icon: Briefcase },
  { key: "decision", label: "Decision", icon: Award },
];

function stageIndex(status) {
  if (status === "accepted" || status === "rejected") return 3;
  const i = STAGES.findIndex((s) => s.key === status);
  return i >= 0 ? i : 0;
}

function Stepper({ status }) {
  const active = stageIndex(status);
  const isReject = status === "rejected";
  const isAccept = status === "accepted";
  return (
    <div data-testid={`stepper-${status}`} className="flex items-center gap-0">
      {STAGES.map((s, i) => {
        const done = i < active;
        const current = i === active;
        const reachedDecision = i === 3 && (isAccept || isReject);
        let bg = "bg-[#F0EDE3]";
        let text = "text-[#8A8A8A]";
        let border = "border-[#E8E5DC]";
        if (done) { bg = "bg-[#A89968]"; text = "text-white"; border = "border-[#A89968]"; }
        if (current && !reachedDecision) { bg = "bg-[#1F1F1F]"; text = "text-white"; border = "border-[#1F1F1F]"; }
        if (reachedDecision && isAccept) { bg = "bg-[#65824F]"; text = "text-white"; border = "border-[#65824F]"; }
        if (reachedDecision && isReject) { bg = "bg-[#B05A4F]"; text = "text-white"; border = "border-[#B05A4F]"; }

        const Icon = reachedDecision ? (isAccept ? CheckCircle2 : XCircle) : s.icon;
        return (
          <React.Fragment key={s.key}>
            <div className="flex flex-col items-center gap-1.5">
              <div className={`w-9 h-9 border ${border} ${bg} ${text} flex items-center justify-center transition-colors`}>
                <Icon size={14} />
              </div>
              <div className={`text-[10px] uppercase tracking-wider font-medium ${current ? "text-[#1F1F1F]" : "text-[#8A8A8A]"}`}>
                {reachedDecision ? (isAccept ? "Accepted" : "Rejected") : s.label}
              </div>
            </div>
            {i < STAGES.length - 1 && (
              <div className={`flex-1 h-px mx-1.5 mb-5 ${done ? "bg-[#A89968]" : "bg-[#E8E5DC]"}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function timeAgo(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  const days = Math.floor(diffMs / 86400000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

export default function ApplicantDashboard() {
  const { user } = useAuth();
  const [apps, setApps] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, p] = await Promise.all([
          apiClient.get("/applications/mine"),
          apiClient.get("/profile").catch(() => null),
        ]);
        setApps(a.data || []);
        setProfile(p?.data?.profile || null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const summary = useMemo(() => {
    const counts = { total: apps.length, pending: 0, review: 0, interview: 0, accepted: 0, rejected: 0 };
    apps.forEach((a) => { if (counts[a.status] !== undefined) counts[a.status] += 1; });
    return counts;
  }, [apps]);

  const bestMatch = useMemo(() => {
    const scored = apps.filter((a) => a.ai_analysis?.score != null);
    if (!scored.length) return null;
    return scored.reduce((m, a) => (a.ai_analysis.score > (m?.ai_analysis?.score || 0) ? a : m), null);
  }, [apps]);

  const firstName = (profile?.full_name_ktp || user?.name || "Pelamar").split(" ")[0];

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-12 space-y-8">
      {/* Greeting */}
      <div className="relative overflow-hidden border border-[#E8E5DC] bg-gradient-to-br from-[#FAF9F6] via-white to-[#F5EFE2] p-8 lg:p-10">
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2">
              Career portal · Archi Indonesia
            </div>
            <h1 className="font-display text-3xl lg:text-5xl font-bold tracking-tight text-[#1F1F1F] leading-[1.05]">
              Halo,
              <br />
              <span className="text-[#A89968]">{firstName}</span>
              <span className="text-[#8C6F3A]">.</span>
            </h1>
            <p className="text-sm text-[#525252] mt-3 max-w-xl leading-relaxed">
              {apps.length === 0
                ? "Anda belum melamar lowongan apa pun. Telusuri posisi terbuka di bawah."
                : `Anda memiliki ${apps.length} aplikasi terkirim. ${
                    summary.interview + summary.accepted > 0
                      ? `${summary.interview + summary.accepted} di antaranya sudah lolos ke tahap lanjutan.`
                      : "Pantau status di bawah."
                  }`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/"
              data-testid="dashboard-browse-btn"
              className="inline-flex items-center gap-1.5 bg-[#A89968] hover:bg-[#8C7E55] text-white px-4 py-2.5 text-sm font-medium transition-colors"
            >
              <Briefcase size={14} /> Browse jobs
            </Link>
            <Link
              to="/profile"
              data-testid="dashboard-edit-profile"
              className="inline-flex items-center gap-1.5 bg-white border border-[#E8E5DC] hover:border-[#A89968] text-[#1F1F1F] px-4 py-2.5 text-sm font-medium transition-colors"
            >
              <FileText size={14} /> Edit profile
            </Link>
          </div>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-[#E8E5DC] border border-[#E8E5DC]">
        {[
          { label: "Total", value: summary.total, color: "text-[#1F1F1F]" },
          { label: "Pending", value: summary.pending, color: "text-[#92400E]" },
          { label: "In Review", value: summary.review, color: "text-[#1E40AF]" },
          { label: "Interview", value: summary.interview, color: "text-[#5B21B6]" },
          { label: "Decision", value: summary.accepted + summary.rejected, color: "text-[#065F46]" },
        ].map((s) => (
          <div key={s.label} data-testid={`mini-stat-${s.label.toLowerCase()}`} className="bg-white p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A8A8A]">
              {s.label}
            </div>
            <div className={`font-display font-bold text-3xl mt-2 ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Best match callout */}
      {bestMatch && (
        <div data-testid="best-match-callout" className="border border-[#8C6F3A]/40 bg-[#F5EFE2] p-6 lg:p-8 flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="w-20 h-20 bg-white border border-[#A89968] flex items-center justify-center shrink-0">
            <div className="text-center">
              <div className="font-display font-bold text-3xl text-[#8C6F3A] leading-none">
                {bestMatch.ai_analysis.score}
              </div>
              <div className="text-[9px] uppercase tracking-wider text-[#8A8A8A] mt-0.5">AI match</div>
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-1 inline-flex items-center gap-1.5">
              <Sparkles size={12} /> Skor tertinggi Anda
            </div>
            <div className="font-display font-bold text-xl text-[#1F1F1F]">
              {bestMatch.job?.title}
            </div>
            <div className="text-sm text-[#525252] mt-0.5">{bestMatch.job?.company} · {bestMatch.job?.location}</div>
            <p className="text-sm text-[#525252] mt-2 line-clamp-2 leading-relaxed">
              {bestMatch.ai_analysis.summary}
            </p>
          </div>
          <div className="text-[10px] uppercase tracking-wider font-semibold bg-white border border-[#A89968] text-[#8C6F3A] px-3 py-1.5">
            {bestMatch.ai_analysis.recommendation}
          </div>
        </div>
      )}

      {/* Applications timeline */}
      <div>
        <div className="flex items-end justify-between mb-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-1">
              Application timeline
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1F1F1F] tracking-tight">
              Lamaran Anda
            </h2>
          </div>
        </div>

        {loading ? (
          <div data-testid="dashboard-loading" className="text-[#8A8A8A]">Loading…</div>
        ) : apps.length === 0 ? (
          <div data-testid="dashboard-empty" className="border border-dashed border-[#E8E5DC] p-12 lg:p-16 text-center bg-white">
            <div className="w-12 h-12 bg-[#F5EFE2] text-[#8C6F3A] flex items-center justify-center mx-auto">
              <Briefcase size={20} />
            </div>
            <div className="font-display font-bold text-xl mt-4 text-[#1F1F1F]">Belum ada lamaran</div>
            <p className="text-[#525252] mt-2 text-sm max-w-md mx-auto">
              Telusuri lowongan terbuka di Toka Tindung Site dan Jakarta HQ. Apply hanya butuh 2 menit.
            </p>
            <Link
              to="/"
              data-testid="dashboard-browse-link"
              className="inline-block mt-5 bg-[#A89968] hover:bg-[#8C7E55] text-white px-5 py-2.5 text-sm transition-colors"
            >
              Browse jobs →
            </Link>
          </div>
        ) : (
          <div data-testid="dashboard-applications-list" className="space-y-4">
            {apps.map((a) => (
              <div
                key={a.id}
                data-testid={`my-application-${a.id}`}
                className="border border-[#E8E5DC] bg-white p-6 lg:p-8 hover:border-[#A89968] transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-6">
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-[0.22em] text-[#8A8A8A] mb-1">
                      Applied {timeAgo(a.applied_at)}
                    </div>
                    <h3 className="font-display font-bold text-xl text-[#1F1F1F] tracking-tight">
                      {a.job?.title || "—"}
                    </h3>
                    <div className="text-sm text-[#525252] mt-1.5 flex flex-wrap gap-x-5 gap-y-1">
                      <span className="inline-flex items-center gap-1.5"><Briefcase size={12} /> {a.job?.company}</span>
                      <span className="inline-flex items-center gap-1.5"><MapPin size={12} /> {a.job?.location}</span>
                      <span className="inline-flex items-center gap-1.5"><Calendar size={12} /> {new Date(a.applied_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {a.ai_analysis?.score != null && (
                      <div data-testid={`my-ai-score-${a.id}`} className="text-right border-r border-[#E8E5DC] pr-4">
                        <div className="text-[10px] uppercase tracking-wider text-[#8A8A8A]">AI Score</div>
                        <div className="font-display font-bold text-2xl text-[#8C6F3A] leading-none mt-1">
                          {a.ai_analysis.score}
                        </div>
                        <div className="text-[10px] text-[#8A8A8A] mt-0.5">{a.ai_analysis.recommendation}</div>
                      </div>
                    )}
                    <StatusBadge status={a.status} />
                  </div>
                </div>
                <Stepper status={a.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
