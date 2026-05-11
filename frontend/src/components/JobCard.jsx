import React from "react";
import { Link } from "react-router-dom";
import { MapPin, Briefcase, Clock, ArrowRight } from "lucide-react";

export default function JobCard({ job }) {
  return (
    <Link
      to={`/jobs/${job.id}`}
      data-testid={`job-card-${job.id}`}
      className="job-card block border border-gray-200 bg-white p-6 group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
          {job.category}
        </div>
        {job.status === "closed" && (
          <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700">Closed</span>
        )}
      </div>
      <h3 className="font-display font-bold text-xl mt-3 leading-tight group-hover:text-[#A89968]">
        {job.title}
      </h3>
      <div className="text-sm text-gray-700 mt-1">{job.company}</div>
      <div className="mt-5 grid grid-cols-2 gap-2 text-xs text-gray-600">
        <span className="inline-flex items-center gap-1.5">
          <MapPin size={12} /> {job.location}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Briefcase size={12} /> {job.type}
        </span>
        {job.salary_range && (
          <span className="inline-flex items-center gap-1.5 col-span-2">
            <Clock size={12} /> {job.salary_range}
          </span>
        )}
      </div>
      <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
        <span className="text-gray-500">{job.applications_count ?? 0} applicants</span>
        <span className="inline-flex items-center gap-1 text-[#A89968] font-medium">
          View <ArrowRight size={14} />
        </span>
      </div>
    </Link>
  );
}
