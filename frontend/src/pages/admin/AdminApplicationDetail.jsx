import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiClient, formatApiError, API } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import StatusBadge from "@/components/StatusBadge";
import { toast } from "sonner";
import { ArrowLeft, Sparkles, Mail, Phone, Calendar, FileText, CheckCircle2, AlertTriangle } from "lucide-react";

const STATUSES = ["pending", "review", "interview", "accepted", "rejected"];

function ScoreRing({ score }) {
  const pct = Math.max(0, Math.min(100, score || 0));
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (pct / 100) * circumference;
  const color = pct >= 75 ? "#10B981" : pct >= 50 ? "#FF6B00" : "#EF4444";
  return (
    <div className="relative w-32 h-32" data-testid="ai-score-ring">
      <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="42" stroke="#F3F4F6" strokeWidth="8" fill="none" />
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div className="font-display font-black text-3xl">{pct}</div>
        <div className="text-[10px] uppercase tracking-wider text-gray-500">match</div>
      </div>
    </div>
  );
}

export default function AdminApplicationDetail() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [updating, setUpdating] = useState(false);

  const fetchApp = async () => {
    try {
      const { data } = await apiClient.get(`/applications/${id}`);
      setApp(data);
    } catch {
      setApp(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchApp(); }, [id]);

  const onAnalyze = async () => {
    setAnalyzing(true);
    try {
      const { data } = await apiClient.post(`/applications/${id}/analyze`);
      setApp((prev) => ({ ...prev, ai_analysis: data }));
      toast.success("AI analysis complete");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const onStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      const { data } = await apiClient.put(`/applications/${id}/status`, { status: newStatus });
      setApp(data);
      toast.success(`Status updated to ${newStatus}`);
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="text-gray-500">Loading…</div>;
  if (!app) return <div className="text-gray-500">Application not found.</div>;

  const ai = app.ai_analysis;
  const cvUrl = `${API}/applications/${id}/cv`;

  return (
    <div>
      <Link
        to="/admin/applications"
        data-testid="appdetail-back"
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#002FA7] mb-6"
      >
        <ArrowLeft size={14} /> All applications
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: applicant info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="border border-gray-200 bg-white p-6">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-2">
              Applicant
            </div>
            <h1 data-testid="appdetail-name" className="font-display text-3xl font-black tracking-tight">
              {app.full_name}
            </h1>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-700">
              <span className="inline-flex items-center gap-1.5"><Mail size={14} /> {app.email}</span>
              <span className="inline-flex items-center gap-1.5"><Phone size={14} /> {app.phone}</span>
              <span className="inline-flex items-center gap-1.5"><Calendar size={14} /> Applied {new Date(app.applied_at).toLocaleDateString()}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="border border-gray-200 p-3">
                <div className="text-xs uppercase tracking-wider text-gray-500">Experience</div>
                <div className="font-display font-bold text-xl">{app.experience_years} yrs</div>
              </div>
              <div className="border border-gray-200 p-3">
                <div className="text-xs uppercase tracking-wider text-gray-500">Applied for</div>
                <div className="font-display font-bold text-base leading-tight">{app.job?.title}</div>
                <div className="text-xs text-gray-500">{app.job?.company}</div>
              </div>
            </div>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <h3 className="font-display font-bold text-lg mb-2">Cover letter</h3>
            <p data-testid="appdetail-cover" className="whitespace-pre-wrap text-gray-700 leading-relaxed text-sm">
              {app.cover_letter || <span className="text-gray-400 italic">No cover letter provided.</span>}
            </p>
          </div>

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-bold text-lg">CV / Resume</h3>
              <a
                href={cvUrl}
                target="_blank"
                rel="noreferrer"
                data-testid="appdetail-cv-link"
                className="inline-flex items-center gap-1.5 text-sm text-[#002FA7] hover:underline"
              >
                <FileText size={14} /> Open {app.cv_filename || "CV"}
              </a>
            </div>
            <p className="text-xs text-gray-500">Click the link above to view the uploaded CV.</p>
          </div>
        </div>

        {/* Right: AI panel + actions */}
        <div className="space-y-6">
          <div className="border border-gray-200 bg-white p-6">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-3">
              Status
            </div>
            <Select
              value={app.status}
              onValueChange={onStatusChange}
              disabled={updating}
            >
              <SelectTrigger data-testid="appdetail-status-select" className="rounded-none border-gray-300 h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="mt-3"><StatusBadge status={app.status} /></div>
          </div>

          <div className="border-2 border-[#FF6B00] bg-[#FFF8F2] p-6">
            <div className="flex items-center gap-2 text-[#FF6B00]">
              <Sparkles size={16} />
              <span className="text-xs font-semibold uppercase tracking-[0.22em]">AI Compatibility</span>
            </div>
            <h3 className="font-display font-bold text-xl mt-1">Claude Sonnet 4.5</h3>

            {!ai ? (
              <div className="mt-4">
                <p className="text-sm text-gray-700">
                  Run a deep analysis of this CV against the job description.
                </p>
                <Button
                  data-testid="appdetail-analyze-btn"
                  onClick={onAnalyze}
                  disabled={analyzing}
                  className="mt-3 w-full bg-[#FF6B00] text-white hover:bg-[#E25E00] hover:text-white rounded-none"
                >
                  {analyzing ? "Analyzing…" : "Run AI analysis →"}
                </Button>
              </div>
            ) : (
              <div className="mt-4">
                <div className="flex items-center gap-5">
                  <ScoreRing score={ai.score} />
                  <div className="flex-1">
                    <div className="text-xs uppercase tracking-wider text-gray-500">Recommendation</div>
                    <div data-testid="appdetail-recommendation" className="font-display font-bold text-lg">
                      {ai.recommendation || "—"}
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-sm text-gray-700 leading-relaxed border-t border-gray-200 pt-4">
                  {ai.summary}
                </div>

                {ai.strengths?.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-green-700 flex items-center gap-1 mb-2">
                      <CheckCircle2 size={12} /> Strengths
                    </div>
                    <ul className="text-sm space-y-1 list-disc pl-5 text-gray-700">
                      {ai.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}

                {ai.gaps?.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-red-700 flex items-center gap-1 mb-2">
                      <AlertTriangle size={12} /> Gaps
                    </div>
                    <ul className="text-sm space-y-1 list-disc pl-5 text-gray-700">
                      {ai.gaps.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}

                {(ai.skills_matched?.length > 0 || ai.skills_missing?.length > 0) && (
                  <div className="mt-4 grid grid-cols-1 gap-3">
                    {ai.skills_matched?.length > 0 && (
                      <div>
                        <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">Matched skills</div>
                        <div className="flex flex-wrap gap-1.5">
                          {ai.skills_matched.map((s, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 bg-green-100 text-green-800">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {ai.skills_missing?.length > 0 && (
                      <div>
                        <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">Missing skills</div>
                        <div className="flex flex-wrap gap-1.5">
                          {ai.skills_missing.map((s, i) => (
                            <span key={i} className="text-xs px-2 py-0.5 bg-red-100 text-red-800">{s}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  data-testid="appdetail-rerun-btn"
                  variant="outline"
                  onClick={onAnalyze}
                  disabled={analyzing}
                  className="mt-5 w-full rounded-none border-[#FF6B00] text-[#FF6B00] hover:bg-[#FF6B00] hover:text-white"
                >
                  {analyzing ? "Re-analyzing…" : "Re-run analysis"}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
