import React, { useEffect, useMemo, useState } from "react";
import { apiClient } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import JobCard from "@/components/JobCard";
import { Search, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router-dom";

const HERO_IMG =
  "https://static.prod-images.emergentagent.com/jobs/7d1a0343-d34e-4228-86c8-8971379b3dc1/images/e2bc3fc8ea87cbb7d98dfe0b0dbb34cbc0dd890ef2db3a33684a4e6c71459ed0.png";

export default function LandingPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const params = { only_open: true };
      if (q) params.q = q;
      if (location) params.location = location;
      if (type && type !== "all") params.type = type;
      if (category && category !== "all") params.category = category;
      const { data } = await apiClient.get("/jobs", { params });
      setJobs(data);
    } catch (e) {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categories = useMemo(() => {
    const s = new Set(jobs.map((j) => j.category));
    return Array.from(s);
  }, [jobs]);

  const onSearch = (e) => {
    e.preventDefault();
    fetchJobs();
  };

  return (
    <div>
      {/* Hero */}
      <section className="relative border-b border-gray-200">
        <div
          className="absolute inset-0 grid-bg opacity-50 pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-12 py-20 lg:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A] mb-5">
              AI-augmented recruitment platform
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[0.95] tracking-tight">
              Find your next role.
              <br />
              <span className="text-[#A89968]">Powered by intelligence</span>
              <span className="text-[#8C6F3A]">.</span>
            </h1>
            <p className="mt-6 text-base sm:text-lg text-gray-700 max-w-xl leading-relaxed">
              Browse curated openings and apply in minutes. Our Claude-powered ATS analyses
              your CV against every role for an honest compatibility score.
            </p>

            <form onSubmit={onSearch} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  data-testid="hero-search-input"
                  placeholder="Job title, company, or keyword"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  className="pl-10 h-12 border-gray-300 rounded-none focus-visible:ring-[#A89968]"
                />
              </div>
              <Input
                data-testid="hero-location-input"
                placeholder="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="h-12 sm:w-48 border-gray-300 rounded-none"
              />
              <Button
                data-testid="hero-search-btn"
                type="submit"
                className="h-12 bg-[#A89968] text-white hover:bg-[#8C7E55] hover:text-white rounded-none px-8"
              >
                Search
              </Button>
            </form>

            <div className="mt-10 grid grid-cols-3 max-w-md gap-6">
              <div>
                <div className="font-display text-3xl font-bold">{jobs.length || "—"}</div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Open roles</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold">AI</div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">Match score</div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold">2 min</div>
                <div className="text-xs text-gray-500 uppercase tracking-wider mt-1">To apply</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 hidden lg:block">
            <div className="aspect-[4/5] border border-gray-200 overflow-hidden">
              <img
                src={HERO_IMG}
                alt="Architectural minimalist hero"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Feature strip */}
      <section className="border-b border-gray-200 bg-[#FAFAFA]">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Sparkles, title: "Claude Sonnet 4.5 analysis", desc: "Every CV is scored against the JD with strengths, gaps, and a clear recommendation." },
            { icon: ShieldCheck, title: "Transparent process", desc: "Track your application status from pending to interview, all in one place." },
            { icon: Zap, title: "Fast applications", desc: "Upload your CV once, apply to any opening in under two minutes." },
          ].map((f, i) => (
            <div key={i} data-testid={`feature-${i}`} className="flex gap-4">
              <div className="w-10 h-10 bg-white border border-gray-200 flex items-center justify-center shrink-0">
                <f.icon size={18} className="text-[#8C6F3A]" />
              </div>
              <div>
                <div className="font-display font-bold text-base">{f.title}</div>
                <div className="text-sm text-gray-600 mt-1 leading-relaxed">{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Jobs */}
      <section className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
        <div className="flex items-end justify-between mb-8">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-2">
              Open positions
            </div>
            <h2 className="font-display text-3xl lg:text-4xl font-bold tracking-tight">
              Latest openings
            </h2>
          </div>
          <div className="hidden md:flex gap-3">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger data-testid="filter-type" className="w-40 rounded-none border-gray-300">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="Full-time">Full-time</SelectItem>
                <SelectItem value="Part-time">Part-time</SelectItem>
                <SelectItem value="Contract">Contract</SelectItem>
                <SelectItem value="Internship">Internship</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger data-testid="filter-category" className="w-40 rounded-none border-gray-300">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              data-testid="filter-apply-btn"
              variant="outline"
              onClick={fetchJobs}
              className="rounded-none border-gray-300"
            >
              Apply filters
            </Button>
          </div>
        </div>

        {loading ? (
          <div data-testid="jobs-loading" className="text-gray-500">Loading jobs…</div>
        ) : jobs.length === 0 ? (
          <div data-testid="jobs-empty" className="border border-dashed border-gray-300 p-12 text-center">
            <div className="font-display font-bold text-xl">No jobs match your filters</div>
            <p className="text-gray-500 mt-2 text-sm">Try clearing your filters or check back later.</p>
          </div>
        ) : (
          <div data-testid="jobs-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        )}

        <div className="mt-12 border border-gray-200 bg-white p-8 lg:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8C6F3A]">
              For employers
            </div>
            <h3 className="font-display text-2xl lg:text-3xl font-bold mt-2">
              Run your entire hiring pipeline in one place.
            </h3>
            <p className="text-sm text-gray-600 mt-2 max-w-2xl">
              Manage openings, review applicants, and let AI surface the best matches automatically.
            </p>
          </div>
          <Link
            to="/login"
            data-testid="cta-admin-login"
            className="bg-black text-white px-6 py-3 text-sm font-medium hover:bg-[#A89968] transition-colors"
          >
            Admin login →
          </Link>
        </div>
      </section>
    </div>
  );
}
