import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiClient, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, AlertCircle, FileText, User } from "lucide-react";

const INFO_SOURCES = ["LinkedIn", "Website Perusahaan", "JobStreet", "Glints", "Referral", "Lainnya"];

export default function ApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [user, setUser] = useState(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    info_source: "Website Perusahaan",
    salary_expectation: "",
    available_from: "",
    cover_letter: "",
    reason_applying: "",
    company_knowledge: "",
  });

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get(`/jobs/${id}`);
        setJob(data);
      } finally {
        setLoadingJob(false);
      }
    })();
    (async () => {
      try {
        const { data } = await apiClient.get("/profile");
        setProfile(data.profile);
        setUser(data.user);
      } finally {
        setLoadingProfile(false);
      }
    })();
  }, [id]);

  const completed = profile?.profile_completed;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!completed) {
      toast.error("Please complete your profile first.");
      navigate(`/profile?next=/jobs/${id}/apply`);
      return;
    }
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("job_id", id);
      Object.entries(form).forEach(([k, v]) => data.append(k, v || ""));
      await apiClient.post("/applications", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccess(true);
      toast.success("Application submitted!");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingJob || loadingProfile) {
    return <div data-testid="apply-loading" className="max-w-3xl mx-auto px-6 py-20 text-[#525252]">Loading…</div>;
  }
  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="font-display text-2xl font-bold">Job not found</h2>
        <Link to="/" className="text-[#A89968] mt-3 inline-block">← Back to jobs</Link>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <div className="border border-[#E8E5DC] p-10 text-center">
          <CheckCircle2 className="text-green-600 mx-auto" size={40} />
          <h1 className="font-display text-3xl font-bold mt-4 tracking-tight">Application sent!</h1>
          <p className="text-[#525252] mt-2">
            We've received your application for <strong>{job.title}</strong>. You can track its status in your dashboard.
          </p>
          <div className="mt-6 flex gap-3 justify-center">
            <Button data-testid="apply-go-dashboard" onClick={() => navigate("/dashboard")} className="bg-[#A89968] hover:bg-[#8C7E55] text-white rounded-sm">
              My applications
            </Button>
            <Button data-testid="apply-go-home" variant="outline" onClick={() => navigate("/")} className="rounded-sm">
              Browse more jobs
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-12 py-12">
      <Link to={`/jobs/${id}`} className="inline-flex items-center gap-2 text-sm text-[#525252] hover:text-[#A89968] mb-6">
        <ArrowLeft size={14} /> Back to job
      </Link>

      <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-2">
        Apply to · {job.company}
      </div>
      <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1F1F1F] leading-tight">
        {job.title}
      </h1>
      <div className="text-[#525252] mt-1">{job.location} · {job.type}</div>

      {!completed && (
        <div data-testid="apply-incomplete-warning" className="mt-8 border border-[#8C6F3A] bg-[#F5EFE2] p-5 flex items-start gap-3">
          <AlertCircle className="text-[#8C6F3A] shrink-0 mt-0.5" size={20} />
          <div className="flex-1">
            <div className="font-semibold text-[#1F1F1F]">Profile belum lengkap</div>
            <p className="text-sm text-[#525252] mt-1">
              Sebelum melamar, Anda perlu melengkapi data pribadi & mengunggah CV di halaman profile.
              Data ini hanya diisi sekali — semua lamaran berikutnya akan otomatis memakai profile yang sama.
            </p>
            <Button
              data-testid="apply-go-profile"
              onClick={() => navigate(`/profile?next=/jobs/${id}/apply`)}
              className="mt-3 bg-[#A89968] hover:bg-[#8C7E55] text-white rounded-sm"
            >
              Lengkapi profile →
            </Button>
          </div>
        </div>
      )}

      {completed && profile && (
        <div data-testid="apply-profile-summary" className="mt-8 border border-[#E8E5DC] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 bg-[#FAF9F6]">
          <div className="md:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-1">
              Data otomatis dari profile
            </div>
            <div className="font-display font-bold text-lg text-[#1F1F1F] flex items-center gap-2">
              <User size={16} /> {profile.full_name_ktp}
            </div>
            <div className="text-sm text-[#525252] mt-1 space-y-0.5">
              <div>NIK: <span className="font-mono">{profile.nik}</span></div>
              <div>{user?.email} · {user?.phone}</div>
              <div>{profile.education_level} {profile.major} — {profile.institution}</div>
              {profile.work_experiences?.[0]?.position && (
                <div>Posisi saat ini: {profile.work_experiences[0].position} @ {profile.work_experiences[0].company}</div>
              )}
              <div className="inline-flex items-center gap-1.5 text-xs text-[#8A8A8A] mt-2">
                <FileText size={12} /> CV: {profile.cv_filename}
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-2 justify-center">
            <Button data-testid="apply-edit-profile" variant="outline" onClick={() => navigate("/profile")} className="rounded-sm">
              Edit profile
            </Button>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-10 grid gap-6">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A]">
          Pertanyaan khusus untuk posisi ini
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <Label className="font-semibold text-[#1F1F1F]">Sumber Informasi Lowongan *</Label>
            <Select value={form.info_source} onValueChange={(v) => setForm({ ...form, info_source: v })}>
              <SelectTrigger data-testid="apply-info-source" className="mt-1.5 h-11 rounded-sm border-[#E8E5DC]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INFO_SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="font-semibold text-[#1F1F1F]">Harapan Gaji</Label>
            <Input
              data-testid="apply-salary"
              placeholder="contoh: IDR 15.000.000 / bulan, atau Negotiable"
              value={form.salary_expectation}
              onChange={(e) => setForm({ ...form, salary_expectation: e.target.value })}
              className="mt-1.5 h-11 rounded-sm border-[#E8E5DC]"
            />
          </div>
          <div>
            <Label className="font-semibold text-[#1F1F1F]">Ketersediaan Mulai Bekerja</Label>
            <Input
              data-testid="apply-available"
              type="date"
              value={form.available_from}
              onChange={(e) => setForm({ ...form, available_from: e.target.value })}
              className="mt-1.5 h-11 rounded-sm border-[#E8E5DC]"
            />
          </div>
        </div>

        <div>
          <Label className="font-semibold text-[#1F1F1F]">Cover Letter *</Label>
          <Textarea
            data-testid="apply-cover"
            rows={5}
            placeholder="Ceritakan mengapa Anda cocok untuk posisi ini…"
            value={form.cover_letter}
            onChange={(e) => setForm({ ...form, cover_letter: e.target.value })}
            className="mt-1.5 rounded-sm border-[#E8E5DC]"
            required
          />
        </div>
        <div>
          <Label className="font-semibold text-[#1F1F1F]">Alasan Melamar Posisi Ini</Label>
          <Textarea
            data-testid="apply-reason"
            rows={3}
            value={form.reason_applying}
            onChange={(e) => setForm({ ...form, reason_applying: e.target.value })}
            className="mt-1.5 rounded-sm border-[#E8E5DC]"
          />
        </div>
        <div>
          <Label className="font-semibold text-[#1F1F1F]">Pengetahuan Anda tentang PT Archi Indonesia Tbk</Label>
          <Textarea
            data-testid="apply-company-knowledge"
            rows={3}
            placeholder="Apa yang Anda ketahui tentang perusahaan dan operasinya?"
            value={form.company_knowledge}
            onChange={(e) => setForm({ ...form, company_knowledge: e.target.value })}
            className="mt-1.5 rounded-sm border-[#E8E5DC]"
          />
        </div>

        <Button
          data-testid="apply-submit-btn"
          type="submit"
          disabled={submitting || !completed}
          className="h-12 bg-[#A89968] hover:bg-[#8C7E55] text-white rounded-sm mt-2"
        >
          {submitting ? "Submitting…" : completed ? "Submit application →" : "Lengkapi profile terlebih dahulu"}
        </Button>
      </form>
    </div>
  );
}
