import React, { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import { Briefcase, Users, CheckCircle2, Clock } from "lucide-react";

const AI_IMG = "https://static.prod-images.emergentagent.com/jobs/7d1a0343-d34e-4228-86c8-8971379b3dc1/images/2edda01133701be72bcbe5eba1e27ae7b67314629e3694904f0b8d547245818f.png";

function Stat({ label, value, icon: Icon, accent }) {
  return (
    <div data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`} className="border border-gray-200 p-6 bg-white">
      <div className="flex items-start justify-between">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500">{label}</div>
        <Icon size={16} className={accent ? "text-[#8C6F3A]" : "text-[#A89968]"} />
      </div>
      <div className="font-display font-bold text-4xl mt-3 tracking-tight">{value}</div>
    </div>
  );
}

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get("/admin/stats");
        setStats(data);
      } catch {
        setStats(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <div className="text-gray-500">Loading overview…</div>;
  if (!stats) return <div className="text-gray-500">Unable to load stats.</div>;

  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500">
            Overview
          </div>
          <h1 className="font-display text-3xl lg:text-4xl font-bold tracking-tight">
            Hiring control room
          </h1>
        </div>
        <Link
          to="/admin/jobs"
          data-testid="overview-create-job"
          className="bg-[#A89968] text-white px-4 py-2 text-sm hover:bg-[#8C7E55]"
        >
          + New job
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Total Jobs" value={stats.total_jobs} icon={Briefcase} />
        <Stat label="Open Jobs" value={stats.open_jobs} icon={CheckCircle2} />
        <Stat label="Applications" value={stats.total_applications} icon={Users} />
        <Stat label="Pending Review" value={stats.applications_by_status?.pending ?? 0} icon={Clock} accent />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        <div className="lg:col-span-2 border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-bold text-lg">Status breakdown</h3>
          </div>
          <div className="grid grid-cols-5 gap-3">
            {["pending", "review", "interview", "accepted", "rejected"].map((s) => (
              <div key={s} className="border border-gray-200 p-4">
                <StatusBadge status={s} />
                <div className="font-display font-bold text-3xl mt-3">
                  {stats.applications_by_status?.[s] ?? 0}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <h3 className="font-display font-bold text-lg mb-3">Recent applications</h3>
            <div className="grid gap-2">
              {stats.recent_applications?.length ? (
                stats.recent_applications.map((a) => (
                  <Link
                    key={a.id}
                    to={`/admin/applications/${a.id}`}
                    data-testid={`recent-app-${a.id}`}
                    className="flex items-center justify-between border border-gray-200 px-4 py-3 hover:border-[#A89968] transition-colors"
                  >
                    <div>
                      <div className="font-medium">{a.full_name}</div>
                      <div className="text-xs text-gray-500">{a.job?.title} · {a.job?.company}</div>
                    </div>
                    <StatusBadge status={a.status} />
                  </Link>
                ))
              ) : (
                <div className="text-sm text-gray-500">No applications yet.</div>
              )}
            </div>
          </div>
        </div>

        <div className="border border-[#8C6F3A]/30 bg-[#F5EFE2] p-6 flex flex-col">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-2">
            AI assist
          </div>
          <h3 className="font-display font-bold text-xl">Claude Sonnet 4.5 ATS</h3>
          <p className="text-sm text-gray-700 mt-2 flex-1">
            Run AI compatibility analysis on any applicant to instantly see strengths, gaps and a match score.
          </p>
          <img src={AI_IMG} alt="" className="hidden mt-4 w-full h-32 object-cover border border-[#E8E5DC]" />
          <Link
            to="/admin/applications"
            data-testid="overview-go-applications"
            className="mt-4 inline-block bg-black text-white px-4 py-2 text-sm hover:bg-[#A89968]"
          >
            Go to applications →
          </Link>
        </div>
      </div>
    </div>
  );
}
