import React from "react";

export default function Footer() {
  return (
    <footer data-testid="site-footer" className="border-t border-gray-200 mt-24">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="font-display font-black text-2xl tracking-tight">
            HIRE<span className="text-[#FF6B00]">.</span>FLOW
          </div>
          <p className="mt-3 text-sm text-gray-600 max-w-md leading-relaxed">
            A modern AI-powered recruitment platform. Built for transparent, data-driven hiring.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 mb-3">
            For Applicants
          </div>
          <ul className="space-y-2 text-sm">
            <li><a href="/" className="hover:text-[#002FA7]">Browse jobs</a></li>
            <li><a href="/login" className="hover:text-[#002FA7]">Sign in</a></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 mb-3">
            For Employers
          </div>
          <ul className="space-y-2 text-sm">
            <li><a href="/login" className="hover:text-[#002FA7]">Admin panel</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4 text-xs text-gray-500 flex justify-between">
          <span>© {new Date().getFullYear()} HireFlow</span>
          <span className="font-mono">build · v1.0</span>
        </div>
      </div>
    </footer>
  );
}
