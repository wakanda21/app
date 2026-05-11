import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import StatusBadge from "@/components/StatusBadge";
import { Eye, Sparkles } from "lucide-react";

export default function AdminApplications() {
  const [params, setParams] = useSearchParams();
  const initialStatus = params.get("status") || "all";
  const initialJobId = params.get("job_id") || "all";
  const [apps, setApps] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState(initialStatus);
  const [jobId, setJobId] = useState(initialJobId);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [appsRes, jobsRes] = await Promise.all([
        apiClient.get("/applications", {
          params: {
            status: status === "all" ? undefined : status,
            job_id: jobId === "all" ? undefined : jobId,
          },
        }),
        apiClient.get("/jobs"),
      ]);
      setApps(appsRes.data);
      setJobs(jobsRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    const p = {};
    if (status !== "all") p.status = status;
    if (jobId !== "all") p.job_id = jobId;
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, jobId]);

  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500">
            Applications
          </div>
          <h1 className="font-display text-3xl font-black tracking-tight">All applicants</h1>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <Select value={jobId} onValueChange={setJobId}>
          <SelectTrigger data-testid="apps-filter-job" className="w-full sm:w-72 rounded-none border-gray-300">
            <SelectValue placeholder="Filter by job" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All jobs</SelectItem>
            {jobs.map((j) => (
              <SelectItem key={j.id} value={j.id}>{j.title} · {j.company}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger data-testid="apps-filter-status" className="w-full sm:w-52 rounded-none border-gray-300">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="review">In Review</SelectItem>
            <SelectItem value="interview">Interview</SelectItem>
            <SelectItem value="accepted">Accepted</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border border-gray-200 bg-white">
        {loading ? (
          <div className="p-8 text-gray-500">Loading…</div>
        ) : apps.length === 0 ? (
          <div className="p-10 text-center text-gray-500">No applications match filters.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="uppercase tracking-wider text-xs">Applicant</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Job</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Exp.</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Applied</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">Status</TableHead>
                <TableHead className="uppercase tracking-wider text-xs">AI Score</TableHead>
                <TableHead className="uppercase tracking-wider text-xs text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {apps.map((a) => (
                <TableRow key={a.id} data-testid={`admin-app-row-${a.id}`} className="hover:bg-gray-50">
                  <TableCell>
                    <div className="font-medium">{a.full_name}</div>
                    <div className="text-xs text-gray-500">{a.email}</div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{a.job?.title || "—"}</div>
                    <div className="text-xs text-gray-500">{a.job?.company}</div>
                  </TableCell>
                  <TableCell>{a.experience_years}y</TableCell>
                  <TableCell className="text-xs">{new Date(a.applied_at).toLocaleDateString()}</TableCell>
                  <TableCell><StatusBadge status={a.status} /></TableCell>
                  <TableCell>
                    {a.ai_analysis?.score != null ? (
                      <span className="inline-flex items-center gap-1 font-mono font-bold text-[#FF6B00]">
                        <Sparkles size={12} /> {a.ai_analysis.score}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      to={`/admin/applications/${a.id}`}
                      data-testid={`admin-view-app-${a.id}`}
                      className="inline-flex items-center gap-1 text-[#002FA7] text-sm font-medium hover:underline"
                    >
                      <Eye size={14} /> View
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
