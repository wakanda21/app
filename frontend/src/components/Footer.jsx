import React from "react";

export default function Footer() {
  return (
    <footer data-testid="site-footer" className="border-t border-[#E8E5DC] mt-24 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <svg width="28" height="28" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <path d="M20 4 L36 36 H30 L26.5 28 H13.5 L10 36 H4 Z" stroke="#A89968" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M16 22 L24 22" stroke="#A89968" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <div>
              <div className="font-display font-bold text-lg text-[#1F1F1F] tracking-tight">HireFlow</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#8A8A8A]">Recruitment Platform</div>
            </div>
          </div>
          <p className="mt-5 text-sm text-[#525252] max-w-md leading-relaxed">
            A modern AI-augmented recruitment platform. Built for transparent, data-driven hiring with a clean, professional experience.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-3">
            For Applicants
          </div>
          <ul className="space-y-2 text-sm text-[#525252]">
            <li><a href="/" className="hover:text-[#A89968]">Browse careers</a></li>
            <li><a href="/login" className="hover:text-[#A89968]">Sign in</a></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-3">
            For Employers
          </div>
          <ul className="space-y-2 text-sm text-[#525252]">
            <li><a href="/login" className="hover:text-[#A89968]">Admin panel</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#E8E5DC]">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4 text-xs text-[#8A8A8A] flex justify-between">
          <span>© {new Date().getFullYear()} HireFlow</span>
          <span className="font-mono">build · v1.0</span>
        </div>
      </div>
    </footer>
  );
}
