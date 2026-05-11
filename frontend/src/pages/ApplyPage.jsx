import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiClient, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Upload, FileText, ArrowLeft, CheckCircle2 } from "lucide-react";

export default function ApplyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    experience_years: 0,
    cover_letter: "",
  });
  const [cv, setCv] = useState(null);
  const [drag, setDrag] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get(`/jobs/${id}`);
        setJob(data);
      } catch {
        setJob(null);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        full_name: f.full_name || user.name || "",
        email: f.email || user.email || "",
        phone: f.phone || user.phone || "",
      }));
    }
  }, [user]);

  const onFile = (file) => {
    if (!file) return;
    const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"];
    const ext = file.name.split(".").pop().toLowerCase();
    if (!allowed.includes(file.type) && !["pdf", "doc", "docx", "txt"].includes(ext)) {
      toast.error("CV must be PDF, DOC, DOCX, or TXT");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("CV file too large (max 8MB)");
      return;
    }
    setCv(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    if (e.dataTransfer.files?.[0]) onFile(e.dataTransfer.files[0]);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!cv) {
      toast.error("Please upload your CV");
      return;
    }
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("job_id", id);
      data.append("full_name", form.full_name);
      data.append("email", form.email);
      data.append("phone", form.phone);
      data.append("experience_years", String(form.experience_years || 0));
      data.append("cover_letter", form.cover_letter || "");
      data.append("cv", cv);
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

  if (!job) {
    return <div className="max-w-3xl mx-auto px-6 py-20 text-gray-500">Loading job…</div>;
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24">
        <div className="border border-gray-200 p-10 text-center">
          <CheckCircle2 className="text-[#10B981] mx-auto" size={40} />
          <h1 className="font-display text-3xl font-bold mt-4 tracking-tight">
            Application sent!
          </h1>
          <p className="text-gray-600 mt-2">
            We've received your application for <strong>{job.title}</strong>. You can track its status in your dashboard.
          </p>
          <div className="mt-6 flex gap-3 justify-center">
            <Button
              data-testid="apply-go-dashboard"
              onClick={() => navigate("/dashboard")}
              className="bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-none"
            >
              My applications
            </Button>
            <Button
              data-testid="apply-go-home"
              variant="outline"
              onClick={() => navigate("/")}
              className="rounded-none"
            >
              Browse more jobs
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-12 py-12">
      <Link to={`/jobs/${id}`} className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#002FA7] mb-6">
        <ArrowLeft size={14} /> Back to job
      </Link>

      <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-2">
        Apply to
      </div>
      <h1 className="font-display text-3xl lg:text-4xl font-black tracking-tight leading-none">
        {job.title}
      </h1>
      <div className="text-gray-600 mt-1">{job.company} · {job.location}</div>

      <form onSubmit={onSubmit} className="mt-10 grid gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <Label className="font-semibold">Full name *</Label>
            <Input
              data-testid="apply-fullname"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1.5 h-11 border-gray-300 rounded-none"
            />
          </div>
          <div>
            <Label className="font-semibold">Email *</Label>
            <Input
              data-testid="apply-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1.5 h-11 border-gray-300 rounded-none"
            />
          </div>
          <div>
            <Label className="font-semibold">Phone *</Label>
            <Input
              data-testid="apply-phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1.5 h-11 border-gray-300 rounded-none"
            />
          </div>
          <div>
            <Label className="font-semibold">Years of experience</Label>
            <Input
              data-testid="apply-experience"
              type="number"
              min={0}
              max={50}
              value={form.experience_years}
              onChange={(e) => setForm({ ...form, experience_years: e.target.value })}
              className="mt-1.5 h-11 border-gray-300 rounded-none"
            />
          </div>
        </div>

        <div>
          <Label className="font-semibold">Cover letter</Label>
          <Textarea
            data-testid="apply-cover-letter"
            rows={6}
            placeholder="Tell us why you're a great fit for this role…"
            value={form.cover_letter}
            onChange={(e) => setForm({ ...form, cover_letter: e.target.value })}
            className="mt-1.5 border-gray-300 rounded-none focus-visible:ring-[#002FA7]"
          />
        </div>

        <div>
          <Label className="font-semibold">CV / Resume *</Label>
          <div
            data-testid="apply-cv-dropzone"
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`dashed-dropzone mt-1.5 px-6 py-10 text-center cursor-pointer ${drag ? "is-drag" : ""}`}
          >
            <input
              ref={fileInputRef}
              data-testid="apply-cv-input"
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              onChange={(e) => onFile(e.target.files?.[0])}
              className="hidden"
            />
            {cv ? (
              <div className="flex items-center justify-center gap-3">
                <FileText className="text-[#002FA7]" size={20} />
                <div className="text-sm">
                  <div className="font-medium">{cv.name}</div>
                  <div className="text-gray-500 text-xs">{(cv.size / 1024).toFixed(1)} KB · click to replace</div>
                </div>
              </div>
            ) : (
              <div>
                <Upload className="mx-auto text-gray-400" size={24} />
                <div className="mt-2 text-sm font-medium">
                  Click to upload or drag & drop
                </div>
                <div className="text-xs text-gray-500 mt-0.5">PDF, DOC, DOCX, TXT · max 8MB</div>
              </div>
            )}
          </div>
        </div>

        <Button
          data-testid="apply-submit-btn"
          type="submit"
          disabled={submitting}
          className="h-12 bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-none mt-2"
        >
          {submitting ? "Submitting…" : "Submit application →"}
        </Button>
      </form>
    </div>
  );
}
