import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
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
import { Upload, FileText, Trash2, Plus, CheckCircle2, AlertCircle } from "lucide-react";

const MARITAL = ["Single", "Married", "Divorced", "Widowed"];
const BLOOD = ["-", "A", "B", "AB", "O"];
const EDU_LEVELS = ["SMA/SMK", "D3", "S1", "S2", "S3"];

function Section({ title, subtitle, children, testId }) {
  return (
    <section data-testid={testId} className="border border-[#E8E5DC] bg-white p-6 lg:p-8">
      <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-1">
        {title}
      </div>
      {subtitle && <p className="text-xs text-[#8A8A8A] mb-5">{subtitle}</p>}
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

function Field({ label, required, children, full }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <Label className="font-semibold text-[#1F1F1F]">
        {label} {required && <span className="text-[#8C6F3A]">*</span>}
      </Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

const DOC_TYPES = [
  { kind: "photo", label: "Pas Foto", accept: "image/jpeg,image/png,image/webp", required: false, hint: "JPG/PNG/WebP, max 8MB" },
  { kind: "cv", label: "CV / Curriculum Vitae", accept: ".pdf,.doc,.docx,.txt", required: true, hint: "PDF/DOC/DOCX/TXT, max 8MB" },
  { kind: "ktp", label: "KTP", accept: ".pdf,.jpg,.jpeg,.png", required: false, hint: "PDF/JPG/PNG, max 8MB" },
  { kind: "diploma", label: "Ijazah / Transkrip Nilai", accept: ".pdf,.jpg,.jpeg,.png", required: false, hint: "PDF/JPG/PNG, max 8MB" },
  { kind: "portfolio", label: "Portofolio", accept: ".pdf,.doc,.docx,.zip", required: false, hint: "PDF/DOC/ZIP, max 8MB" },
];

function DocumentUploader({ kind, label, hint, accept, profile, onUploaded, required }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const pathField = `${kind === "photo" ? "photo_path" : `${kind}_path`}`;
  const fnameField = kind === "photo" ? null : `${kind}_filename`;
  const has = !!profile?.[pathField];
  const filename = fnameField ? profile?.[fnameField] : null;

  const onPick = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await apiClient.post(`/profile/documents/${kind}`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`${label} uploaded`);
      onUploaded?.(data);
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      data-testid={`doc-uploader-${kind}`}
      className="border border-[#E8E5DC] p-4 flex items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className={`w-10 h-10 flex items-center justify-center shrink-0 ${has ? "bg-[#F5EFE2] text-[#8C6F3A]" : "bg-[#FAF9F6] text-[#8A8A8A]"}`}>
          {has ? <CheckCircle2 size={18} /> : <FileText size={18} />}
        </div>
        <div className="min-w-0">
          <div className="font-semibold text-sm text-[#1F1F1F]">
            {label} {required && <span className="text-[#8C6F3A]">*</span>}
          </div>
          <div className="text-xs text-[#8A8A8A] truncate">{filename || hint}</div>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={(e) => onPick(e.target.files?.[0])}
        className="hidden"
        data-testid={`doc-input-${kind}`}
      />
      <Button
        data-testid={`doc-upload-btn-${kind}`}
        type="button"
        size="sm"
        variant={has ? "outline" : "default"}
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={has ? "rounded-sm" : "rounded-sm bg-[#A89968] hover:bg-[#8C7E55] text-white"}
      >
        <Upload size={14} /> {uploading ? "Uploading…" : has ? "Replace" : "Upload"}
      </Button>
    </div>
  );
}

const EMPTY_WORK = {
  company: "",
  position: "",
  start_date: "",
  end_date: "",
  reason_leaving: "",
  responsibilities: "",
};

export default function ProfilePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nextUrl = params.get("next");

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchProfile = async () => {
    try {
      const { data } = await apiClient.get("/profile");
      setProfile({ ...data.profile, work_experiences: data.profile.work_experiences || [] });
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const set = (k, v) => setProfile((p) => ({ ...p, [k]: v }));
  const setWork = (i, k, v) => {
    setProfile((p) => {
      const arr = [...(p.work_experiences || [])];
      arr[i] = { ...arr[i], [k]: v };
      return { ...p, work_experiences: arr };
    });
  };
  const addWork = () => set("work_experiences", [...(profile.work_experiences || []), { ...EMPTY_WORK }]);
  const removeWork = (i) => set("work_experiences", profile.work_experiences.filter((_, idx) => idx !== i));

  const onSave = async () => {
    setSaving(true);
    try {
      const { data } = await apiClient.put("/profile", profile);
      setProfile({ ...data.profile, work_experiences: data.profile.work_experiences || [] });
      toast.success("Profile saved");
      if (data.profile.profile_completed && nextUrl) {
        navigate(nextUrl);
      }
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return <div data-testid="profile-loading" className="max-w-5xl mx-auto px-6 py-20 text-[#525252]">Loading profile…</div>;
  }

  const completed = profile.profile_completed;

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-12 py-12">
      <div className="flex items-end justify-between mb-6 flex-wrap gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-1">
            Applicant profile
          </div>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight text-[#1F1F1F]">
            Personal data & supporting documents
          </h1>
          <p className="text-sm text-[#525252] mt-2 max-w-2xl">
            Lengkapi data berikut sekali saja. Saat melamar lowongan, Anda tidak perlu mengisi ulang data pribadi —
            hanya menjawab pertanyaan spesifik untuk posisi yang dilamar.
          </p>
        </div>
        <div data-testid="profile-completion" className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider ${completed ? "bg-green-100 text-green-800" : "bg-[#F5EFE2] text-[#8C6F3A]"}`}>
          {completed ? <span className="inline-flex items-center gap-1.5"><CheckCircle2 size={14} /> Profile complete</span> : <span className="inline-flex items-center gap-1.5"><AlertCircle size={14} /> Profile incomplete</span>}
        </div>
      </div>

      {nextUrl && !completed && (
        <div className="border border-[#8C6F3A] bg-[#F5EFE2] p-4 mb-6 text-sm text-[#8C6F3A]">
          Anda mencoba melamar suatu posisi. Lengkapi profile terlebih dahulu untuk melanjutkan apply.
        </div>
      )}

      <div className="grid gap-6">
        {/* 1. Personal Data */}
        <Section title="1. Data Pribadi" subtitle="Sesuai KTP" testId="section-personal">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Lengkap (sesuai KTP)" required>
              <Input data-testid="p-fullname" value={profile.full_name_ktp || ""} onChange={(e) => set("full_name_ktp", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="NIK (16 digit)" required>
              <Input data-testid="p-nik" maxLength={16} value={profile.nik || ""} onChange={(e) => set("nik", e.target.value.replace(/\D/g, ""))} className="h-11 rounded-sm border-[#E8E5DC] font-mono" />
            </Field>
            <Field label="Tempat Lahir" required>
              <Input data-testid="p-birthplace" value={profile.birth_place || ""} onChange={(e) => set("birth_place", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Tanggal Lahir" required>
              <Input data-testid="p-birthdate" type="date" value={profile.birth_date || ""} onChange={(e) => set("birth_date", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Alamat Sesuai KTP" required full>
              <Textarea data-testid="p-address-ktp" rows={2} value={profile.address_ktp || ""} onChange={(e) => set("address_ktp", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Alamat Domisili (jika berbeda)" full>
              <Textarea data-testid="p-address-domicile" rows={2} value={profile.address_domicile || ""} onChange={(e) => set("address_domicile", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Status Pernikahan" required>
              <Select value={profile.marital_status || ""} onValueChange={(v) => set("marital_status", v)}>
                <SelectTrigger data-testid="p-marital" className="h-11 rounded-sm border-[#E8E5DC]">
                  <SelectValue placeholder="Pilih status" />
                </SelectTrigger>
                <SelectContent>
                  {MARITAL.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Golongan Darah">
              <Select value={profile.blood_type || ""} onValueChange={(v) => set("blood_type", v)}>
                <SelectTrigger data-testid="p-blood" className="h-11 rounded-sm border-[#E8E5DC]">
                  <SelectValue placeholder="-" />
                </SelectTrigger>
                <SelectContent>
                  {BLOOD.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Catatan Kesehatan" full>
              <Input data-testid="p-health" value={profile.health_notes || ""} onChange={(e) => set("health_notes", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
          </div>
        </Section>

        {/* 3. Education */}
        <Section title="3. Riwayat Pendidikan" subtitle="Pendidikan tertinggi" testId="section-education">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Tingkat Pendidikan" required>
              <Select value={profile.education_level || ""} onValueChange={(v) => set("education_level", v)}>
                <SelectTrigger data-testid="p-edu-level" className="h-11 rounded-sm border-[#E8E5DC]">
                  <SelectValue placeholder="Pilih tingkat" />
                </SelectTrigger>
                <SelectContent>
                  {EDU_LEVELS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Tahun Lulus">
              <Input data-testid="p-edu-year" type="number" min={1960} max={2030} value={profile.graduation_year || ""} onChange={(e) => set("graduation_year", e.target.value ? parseInt(e.target.value) : null)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Nama Institusi" required>
              <Input data-testid="p-edu-inst" value={profile.institution || ""} onChange={(e) => set("institution", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Jurusan">
              <Input data-testid="p-edu-major" value={profile.major || ""} onChange={(e) => set("major", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="IPK (0 - 4.0)">
              <Input data-testid="p-edu-gpa" type="number" step="0.01" min={0} max={4} value={profile.gpa ?? ""} onChange={(e) => set("gpa", e.target.value ? parseFloat(e.target.value) : null)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
          </div>
        </Section>

        {/* 4. Work experience */}
        <Section title="4. Pengalaman Kerja" subtitle="Tambahkan posisi terbaru di paling atas" testId="section-work">
          {(profile.work_experiences || []).length === 0 ? (
            <p className="text-sm text-[#8A8A8A]">Belum ada pengalaman kerja. Klik tombol di bawah untuk menambah.</p>
          ) : (
            <div className="grid gap-5">
              {profile.work_experiences.map((w, i) => (
                <div key={i} data-testid={`work-row-${i}`} className="border border-[#E8E5DC] p-4 grid gap-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#8A8A8A]">Pengalaman #{i + 1}</div>
                    <Button data-testid={`work-remove-${i}`} type="button" variant="ghost" size="sm" onClick={() => removeWork(i)} className="text-red-600 hover:text-red-700"><Trash2 size={14} /></Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field label="Nama Perusahaan">
                      <Input value={w.company || ""} onChange={(e) => setWork(i, "company", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
                    </Field>
                    <Field label="Posisi Terakhir">
                      <Input value={w.position || ""} onChange={(e) => setWork(i, "position", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
                    </Field>
                    <Field label="Tanggal Mulai">
                      <Input type="date" value={w.start_date || ""} onChange={(e) => setWork(i, "start_date", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
                    </Field>
                    <Field label="Tanggal Keluar (kosongkan jika masih aktif)">
                      <Input type="date" value={w.end_date || ""} onChange={(e) => setWork(i, "end_date", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
                    </Field>
                    <Field label="Alasan Berhenti" full>
                      <Input value={w.reason_leaving || ""} onChange={(e) => setWork(i, "reason_leaving", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
                    </Field>
                    <Field label="Tanggung Jawab Utama" full>
                      <Textarea rows={3} value={w.responsibilities || ""} onChange={(e) => setWork(i, "responsibilities", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button data-testid="work-add-btn" type="button" variant="outline" onClick={addWork} className="rounded-sm w-fit"><Plus size={14} /> Tambah Pengalaman</Button>
        </Section>

        {/* 5. Skills */}
        <Section title="5. Keahlian & Organisasi" testId="section-skills">
          <Field label="Keahlian Khusus (pisahkan dengan koma atau baris baru)" full>
            <Textarea data-testid="p-skills" rows={3} value={profile.skills || ""} onChange={(e) => set("skills", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
          </Field>
          <Field label="Sertifikasi" full>
            <Textarea data-testid="p-certs" rows={3} value={profile.certifications || ""} onChange={(e) => set("certifications", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
          </Field>
          <Field label="Pengalaman Organisasi" full>
            <Textarea data-testid="p-org" rows={3} value={profile.organizations || ""} onChange={(e) => set("organizations", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
          </Field>
        </Section>

        {/* 6. Family */}
        <Section title="6. Data Keluarga" subtitle="Opsional — diisi jika diperlukan untuk verifikasi" testId="section-family">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Suami/Istri">
              <Input data-testid="p-spouse" value={profile.spouse_name || ""} onChange={(e) => set("spouse_name", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Nama Anak (pisahkan dengan koma)">
              <Input data-testid="p-children" value={profile.children_names || ""} onChange={(e) => set("children_names", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Nama Ayah">
              <Input data-testid="p-father" value={profile.father_name || ""} onChange={(e) => set("father_name", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
            <Field label="Nama Ibu">
              <Input data-testid="p-mother" value={profile.mother_name || ""} onChange={(e) => set("mother_name", e.target.value)} className="h-11 rounded-sm border-[#E8E5DC]" />
            </Field>
          </div>
        </Section>

        {/* 7. Interview */}
        <Section title="7. Refleksi Diri" subtitle="Akan digunakan sebagai bahan wawancara" testId="section-self">
          <Field label="Kelebihan" full>
            <Textarea data-testid="p-strengths" rows={3} value={profile.strengths || ""} onChange={(e) => set("strengths", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
          </Field>
          <Field label="Kekurangan" full>
            <Textarea data-testid="p-weaknesses" rows={3} value={profile.weaknesses || ""} onChange={(e) => set("weaknesses", e.target.value)} className="rounded-sm border-[#E8E5DC]" />
          </Field>
        </Section>

        {/* 8. Documents */}
        <Section title="8. Dokumen Pendukung" subtitle="Upload sekali, dipakai untuk semua aplikasi Anda" testId="section-documents">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {DOC_TYPES.map((d) => (
              <DocumentUploader
                key={d.kind}
                kind={d.kind}
                label={d.label}
                hint={d.hint}
                accept={d.accept}
                required={d.required}
                profile={profile}
                onUploaded={fetchProfile}
              />
            ))}
          </div>
        </Section>

        <div className="sticky bottom-4 z-10 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-end bg-white border border-[#E8E5DC] p-4">
          <p className="text-xs text-[#8A8A8A] mr-auto">
            {completed
              ? "Profile Anda lengkap. Anda dapat melamar lowongan kapan saja."
              : "Field bertanda * wajib diisi, ditambah upload CV agar profile dianggap lengkap."}
          </p>
          <Button data-testid="profile-save-btn" onClick={onSave} disabled={saving} className="bg-[#A89968] hover:bg-[#8C7E55] text-white rounded-sm h-11 px-6">
            {saving ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </div>
    </div>
  );
}
