import React, { useEffect, useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

const TYPES = ["Full-time", "Part-time", "Contract", "Internship"];
const CATEGORIES = ["Engineering", "Design", "Data", "Marketing", "Operations", "Sales", "Other"];

const EMPTY = {
  title: "",
  company: "",
  location: "",
  type: "Full-time",
  category: "Engineering",
  description: "",
  requirements: "",
  salary_range: "",
  status: "open",
};

export default function AdminJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data } = await apiClient.get("/jobs");
      setJobs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  };

  const openEdit = (job) => {
    setEditing(job);
    setForm({ ...EMPTY, ...job });
    setOpen(true);
  };

  const onSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, salary_range: form.salary_range || null };
      if (editing) {
        await apiClient.put(`/jobs/${editing.id}`, payload);
        toast.success("Job updated");
      } else {
        await apiClient.post("/jobs", payload);
        toast.success("Job created");
      }
      setOpen(false);
      fetchJobs();
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (job) => {
    if (!window.confirm(`Delete "${job.title}"? This will also delete its applications.`)) return;
    try {
      await apiClient.delete(`/jobs/${job.id}`);
      toast.success("Job deleted");
      fetchJobs();
    } catch (err) {
      toast.error(formatApiError(err));
    }
  };

  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500">
            Jobs
          </div>
          <h1 className="font-display text-3xl font-black tracking-tight">Manage openings</h1>
        </div>
        <Button
          data-testid="admin-create-job-btn"
          onClick={openCreate}
          className="bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-none"
        >
          <Plus size={14} /> New job
        </Button>
      </div>

      <div className="border border-gray-200 bg-white">
        {loading ? (
          <div className="p-8 text-gray-500">Loading jobs…</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="uppercase tracking-wider text-xs">Title</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Company</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Type</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Location</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Status</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Apps</TableHead>
                <TableHead className="uppercase tracking-wider text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-500 py-10">
                    No jobs yet — create your first opening.
                  </TableCell>
                </TableRow>
              ) : (
                jobs.map((j) => (
                  <TableRow key={j.id} data-testid={`admin-job-row-${j.id}`} className="hover:bg-gray-50">
                    <TableCell className="font-medium">{j.title}</TableCell>
                    <TableCell>{j.company}</TableCell>
                    <TableCell>{j.type}</TableCell>
                    <TableCell>{j.location}</TableCell>
                    <TableCell>
                      <span className={`text-xs font-semibold uppercase px-2 py-0.5 ${j.status === "open" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-700"}`}>
                        {j.status}
                      </span>
                    </TableCell>
                    <TableCell>{j.applications_count ?? 0}</TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex gap-2">
                        <Button
                          data-testid={`admin-edit-job-${j.id}`}
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(j)}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          data-testid={`admin-delete-job-${j.id}`}
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(j)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent data-testid="admin-job-dialog" className="max-w-2xl rounded-none">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">
              {editing ? "Edit job" : "Create job"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="font-semibold">Title *</Label>
                <Input
                  data-testid="job-form-title"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1.5 rounded-none border-gray-300"
                />
              </div>
              <div>
                <Label className="font-semibold">Company *</Label>
                <Input
                  data-testid="job-form-company"
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  className="mt-1.5 rounded-none border-gray-300"
                />
              </div>
              <div>
                <Label className="font-semibold">Location *</Label>
                <Input
                  data-testid="job-form-location"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="mt-1.5 rounded-none border-gray-300"
                />
              </div>
              <div>
                <Label className="font-semibold">Salary range</Label>
                <Input
                  data-testid="job-form-salary"
                  value={form.salary_range || ""}
                  onChange={(e) => setForm({ ...form, salary_range: e.target.value })}
                  placeholder="IDR 10 - 20 jt"
                  className="mt-1.5 rounded-none border-gray-300"
                />
              </div>
              <div>
                <Label className="font-semibold">Type *</Label>
                <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                  <SelectTrigger data-testid="job-form-type" className="mt-1.5 rounded-none border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="font-semibold">Category *</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger data-testid="job-form-category" className="mt-1.5 rounded-none border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label className="font-semibold">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger data-testid="job-form-status" className="mt-1.5 rounded-none border-gray-300">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="font-semibold">Description *</Label>
              <Textarea
                data-testid="job-form-description"
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1.5 rounded-none border-gray-300"
              />
            </div>
            <div>
              <Label className="font-semibold">Requirements *</Label>
              <Textarea
                data-testid="job-form-requirements"
                rows={4}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                className="mt-1.5 rounded-none border-gray-300"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              data-testid="job-form-cancel"
              variant="outline"
              onClick={() => setOpen(false)}
              className="rounded-none"
            >
              Cancel
            </Button>
            <Button
              data-testid="job-form-save"
              onClick={onSave}
              disabled={saving}
              className="bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-none"
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
