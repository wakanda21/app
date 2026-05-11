import React, { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { Link } from "react-router-dom";
import StatusBadge from "@/components/StatusBadge";
import { Briefcase, MapPin } from "lucide-react";

export default function ApplicantDashboard() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await apiClient.get("/applications/mine");
        setApps(data);
      } catch {
        setApps([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 lg:px-12 py-12">
      <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-2">
        My applications
      </div>
      <h1 className="font-display text-3xl lg:text-4xl font-black tracking-tight">
        Application timeline
      </h1>
      <p className="text-sm text-gray-600 mt-2 max-w-xl">
        Track every job you've applied to and follow your status from pending to decision.
      </p>

      {loading ? (
        <div data-testid="dashboard-loading" className="mt-10 text-gray-500">Loading…</div>
      ) : apps.length === 0 ? (
        <div data-testid="dashboard-empty" className="mt-10 border border-dashed border-gray-300 p-12 text-center">
          <div className="font-display font-bold text-xl">No applications yet</div>
          <p className="text-gray-500 mt-2 text-sm">Browse open positions and apply in minutes.</p>
          <Link
            to="/"
            data-testid="dashboard-browse-link"
            className="inline-block mt-4 bg-[#002FA7] text-white px-5 py-2.5 text-sm hover:bg-[#002480]"
          >
            Browse jobs →
          </Link>
        </div>
      ) : (
        <div data-testid="dashboard-applications-list" className="mt-10 grid gap-4">
          {apps.map((a) => (
            <div
              key={a.id}
              data-testid={`my-application-${a.id}`}
              className="border border-gray-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white"
            >
              <div>
                <div className="text-xs uppercase tracking-wider text-gray-500">
                  Applied {new Date(a.applied_at).toLocaleDateString()}
                </div>
                <div className="font-display font-bold text-xl mt-1">{a.job?.title || "—"}</div>
                <div className="text-sm text-gray-600 mt-1 flex flex-wrap gap-4">
                  <span className="inline-flex items-center gap-1.5"><Briefcase size={12} /> {a.job?.company}</span>
                  <span className="inline-flex items-center gap-1.5"><MapPin size={12} /> {a.job?.location}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={a.status} />
                {a.ai_analysis?.score != null && (
                  <div className="text-right">
                    <div className="text-xs text-gray-500">AI score</div>
                    <div className="font-display font-bold text-2xl text-[#FF6B00]">
                      {a.ai_analysis.score}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
