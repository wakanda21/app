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
import { ArrowLeft, Sparkles, Mail, Phone, Calendar, FileText, CheckCircle2, AlertTriangle, IdCard, MapPin, Heart, Droplet, GraduationCap, Briefcase, Users as UsersIcon } from "lucide-react";

const STATUSES = ["pending", "review", "interview", "accepted", "rejected"];

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="flex flex-col">
      <dt className="text-[11px] uppercase tracking-wider text-gray-500">{label}</dt>
      <dd className="text-sm font-medium text-[#1F1F1F] mt-0.5 break-words">{value}</dd>
    </div>
  );
}

function DocLink({ label, kind, applicantId, available }) {
  if (!available) return null;
  return (
    <a
      href={`${API}/profile/${applicantId}/documents/${kind}`}
      target="_blank"
      rel="noreferrer"
      data-testid={`doc-link-${kind}`}
      className="inline-flex items-center gap-1.5 text-sm text-[#A89968] hover:underline border border-[#E8E5DC] px-3 py-2 hover:border-[#A89968]"
    >
      <FileText size={14} /> {label}
    </a>
  );
}

function ApplicantSnapshot({ snapshot, applicantId }) {
  const s = snapshot || {};
  const photoUrl = s.photo_path ? `${API}/profile/${applicantId}/documents/photo` : null;
  return (
    <div data-testid="appdetail-snapshot" className="border border-gray-200 bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg">Applicant profile snapshot</h3>
        <span className="text-[10px] uppercase tracking-wider text-gray-500">data as submitted</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-5 mb-6">
        {photoUrl && (
          <img src={photoUrl} alt="Applicant" className="w-24 h-24 object-cover border border-[#E8E5DC] shrink-0" />
        )}
        <div className="flex-1">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-1">Data Pribadi</div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <InfoRow label="Nama (KTP)" value={s.full_name_ktp} />
            <InfoRow label="NIK" value={s.nik} />
            <InfoRow label="TTL" value={s.birth_place && s.birth_date ? `${s.birth_place}, ${s.birth_date}` : (s.birth_place || s.birth_date)} />
            <InfoRow label="Status" value={s.marital_status} />
            <InfoRow label="Gol. Darah" value={s.blood_type} />
            <InfoRow label="Kesehatan" value={s.health_notes} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <InfoRow label="Alamat KTP" value={s.address_ktp} />
        <InfoRow label="Alamat Domisili" value={s.address_domicile} />
      </div>

      <div className="border-t border-[#E8E5DC] pt-4 mb-4">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2 flex items-center gap-1.5"><GraduationCap size={14} /> Pendidikan</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          <InfoRow label="Jenjang" value={s.education_level} />
          <InfoRow label="Institusi" value={s.institution} />
          <InfoRow label="Jurusan" value={s.major} />
          <InfoRow label="Tahun Lulus" value={s.graduation_year} />
          <InfoRow label="IPK" value={s.gpa != null ? String(s.gpa) : null} />
        </div>
      </div>

      {s.work_experiences?.length > 0 && (
        <div className="border-t border-[#E8E5DC] pt-4 mb-4">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-3 flex items-center gap-1.5"><Briefcase size={14} /> Pengalaman Kerja</div>
          <div className="space-y-4">
            {s.work_experiences.map((w, i) => (
              <div key={i} className="border-l-2 border-[#A89968] pl-4">
                <div className="font-semibold text-[#1F1F1F]">{w.position} <span className="text-gray-500 font-normal">— {w.company}</span></div>
                <div className="text-xs text-gray-500">{w.start_date || "—"} → {w.end_date || "sekarang"}</div>
                {w.responsibilities && <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{w.responsibilities}</p>}
                {w.reason_leaving && <p className="text-xs text-gray-500 mt-1"><em>Alasan berhenti: {w.reason_leaving}</em></p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {(s.skills || s.certifications || s.organizations) && (
        <div className="border-t border-[#E8E5DC] pt-4 mb-4">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2">Keahlian & Organisasi</div>
          <div className="grid grid-cols-1 gap-3 text-sm">
            <InfoRow label="Keahlian" value={s.skills} />
            <InfoRow label="Sertifikasi" value={s.certifications} />
            <InfoRow label="Organisasi" value={s.organizations} />
          </div>
        </div>
      )}

      {(s.spouse_name || s.children_names || s.father_name || s.mother_name) && (
        <div className="border-t border-[#E8E5DC] pt-4 mb-4">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2 flex items-center gap-1.5"><UsersIcon size={14} /> Data Keluarga</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow label="Suami/Istri" value={s.spouse_name} />
            <InfoRow label="Anak" value={s.children_names} />
            <InfoRow label="Nama Ayah" value={s.father_name} />
            <InfoRow label="Nama Ibu" value={s.mother_name} />
          </div>
        </div>
      )}

      {(s.strengths || s.weaknesses) && (
        <div className="border-t border-[#E8E5DC] pt-4 mb-4">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2">Refleksi Diri</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <InfoRow label="Kelebihan" value={s.strengths} />
            <InfoRow label="Kekurangan" value={s.weaknesses} />
          </div>
        </div>
      )}

      <div className="border-t border-[#E8E5DC] pt-4">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-3">Dokumen Pendukung</div>
        <div className="flex flex-wrap gap-2">
          <DocLink label="CV" kind="cv" applicantId={applicantId} available={!!s.cv_path} />
          <DocLink label="KTP" kind="ktp" applicantId={applicantId} available={!!s.ktp_path} />
          <DocLink label="Ijazah" kind="diploma" applicantId={applicantId} available={!!s.diploma_path} />
          <DocLink label="Portofolio" kind="portfolio" applicantId={applicantId} available={!!s.portfolio_path} />
          <DocLink label="Pas Foto" kind="photo" applicantId={applicantId} available={!!s.photo_path} />
          {!s.cv_path && !s.ktp_path && !s.diploma_path && !s.portfolio_path && !s.photo_path && (
            <span className="text-xs text-gray-500">Hanya CV yang tersedia (dari aplikasi).</span>
          )}
        </div>
      </div>
    </div>
  );
}

function ScoreRing({ score }) {
  const pct = Math.max(0, Math.min(100, score || 0));
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (pct / 100) * circumference;
  const color = pct >= 75 ? "#10B981" : pct >= 50 ? "#8C6F3A" : "#EF4444";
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
        <div className="font-display font-bold text-3xl">{pct}</div>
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
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#A89968] mb-6"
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
            <h1 data-testid="appdetail-name" className="font-display text-3xl font-bold tracking-tight">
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

          {app.applicant_snapshot && (
            <ApplicantSnapshot snapshot={app.applicant_snapshot} applicantId={app.applicant_id} />
          )}

          {(app.info_source || app.salary_expectation || app.available_from || app.reason_applying || app.company_knowledge) && (
            <div data-testid="appdetail-position-answers" className="border border-gray-200 bg-white p-6">
              <h3 className="font-display font-bold text-lg mb-3">Position-specific answers</h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                {app.info_source && (<><dt className="text-gray-500">Sumber Info</dt><dd className="font-medium">{app.info_source}</dd></>)}
                {app.salary_expectation && (<><dt className="text-gray-500">Harapan Gaji</dt><dd className="font-medium">{app.salary_expectation}</dd></>)}
                {app.available_from && (<><dt className="text-gray-500">Mulai Bekerja</dt><dd className="font-medium">{app.available_from}</dd></>)}
              </dl>
              {app.reason_applying && (
                <div className="mt-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">Alasan melamar</div>
                  <p className="whitespace-pre-wrap text-sm text-gray-700">{app.reason_applying}</p>
                </div>
              )}
              {app.company_knowledge && (
                <div className="mt-4">
                  <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">Pengetahuan tentang perusahaan</div>
                  <p className="whitespace-pre-wrap text-sm text-gray-700">{app.company_knowledge}</p>
                </div>
              )}
            </div>
          )}

          <div className="border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display font-bold text-lg">CV / Resume</h3>
              <a
                href={cvUrl}
                target="_blank"
                rel="noreferrer"
                data-testid="appdetail-cv-link"
                className="inline-flex items-center gap-1.5 text-sm text-[#A89968] hover:underline"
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

          <div className="border-2 border-[#8C6F3A] bg-[#FAF6EC] p-6">
            <div className="flex items-center gap-2 text-[#8C6F3A]">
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
                  className="mt-3 w-full bg-[#8C6F3A] text-white hover:bg-[#735A2E] hover:text-white rounded-none"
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
                  className="mt-5 w-full rounded-none border-[#8C6F3A] text-[#8C6F3A] hover:bg-[#8C6F3A] hover:text-white"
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
