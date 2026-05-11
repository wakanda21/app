import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { MapPin, Briefcase, DollarSign, ArrowLeft, Building2 } from "lucide-react";

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get(`/jobs/${id}`);
        setJob(data);
      } catch {
        setJob(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return <div data-testid="job-detail-loading" className="max-w-5xl mx-auto px-6 py-20 text-gray-500">Loading…</div>;
  }
  if (!job) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-20">
        <h2 className="font-display text-2xl font-bold">Job not found</h2>
        <Link to="/" className="text-[#002FA7] mt-3 inline-block">← Back to jobs</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-12 py-12">
      <Link
        to="/"
        data-testid="job-detail-back"
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-[#002FA7] mb-6"
      >
        <ArrowLeft size={14} /> All jobs
      </Link>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
        <div className="md:col-span-2">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-3">
            {job.category}
          </div>
          <h1 data-testid="job-detail-title" className="font-display text-4xl lg:text-5xl font-black tracking-tighter leading-none">
            {job.title}
          </h1>
          <div className="mt-4 inline-flex items-center gap-2 text-gray-700">
            <Building2 size={16} />
            <span className="font-medium">{job.company}</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100">
              <MapPin size={14} /> {job.location}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100">
              <Briefcase size={14} /> {job.type}
            </span>
            {job.salary_range && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100">
                <DollarSign size={14} /> {job.salary_range}
              </span>
            )}
          </div>
        </div>

        <div className="border border-gray-200 p-6">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            Status
          </div>
          <div className="font-display font-bold text-2xl mt-1 capitalize">{job.status}</div>
          <div className="text-xs text-gray-500 mt-1">{job.applications_count ?? 0} applicants so far</div>

          <Button
            data-testid="job-apply-btn"
            disabled={job.status !== "open"}
            onClick={() => navigate(`/jobs/${job.id}/apply`)}
            className="w-full mt-5 h-12 bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-none"
          >
            {job.status === "open" ? "Apply now →" : "Closed"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
        <div className="md:col-span-2 space-y-10">
          <section>
            <h2 className="font-display font-bold text-xl mb-3">About the role</h2>
            <p data-testid="job-description" className="text-gray-700 whitespace-pre-wrap leading-relaxed">
              {job.description}
            </p>
          </section>
          <section>
            <h2 className="font-display font-bold text-xl mb-3">Requirements</h2>
            <p data-testid="job-requirements" className="text-gray-700 whitespace-pre-wrap leading-relaxed">
              {job.requirements}
            </p>
          </section>
        </div>
        <aside className="border-l border-gray-200 pl-6 hidden md:block">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-3">
            Quick details
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-gray-500">Company</dt>
              <dd className="font-medium">{job.company}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Location</dt>
              <dd className="font-medium">{job.location}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Type</dt>
              <dd className="font-medium">{job.type}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Category</dt>
              <dd className="font-medium">{job.category}</dd>
            </div>
            {job.salary_range && (
              <div>
                <dt className="text-gray-500">Compensation</dt>
                <dd className="font-medium">{job.salary_range}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
