import React from "react";

export default function Footer() {
  return (
    <footer data-testid="site-footer" className="border-t border-[#E8E5DC] mt-24 bg-[#FAF9F6]">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2">
          <img
            src="/brand/logo-archi-footer.webp"
            alt="Archi Indonesia"
            className="h-12 w-auto"
          />
          <p className="mt-5 text-sm text-[#525252] max-w-md leading-relaxed">
            PT Archi Indonesia Tbk is one of the largest pure-play gold producers in Indonesia and Southeast Asia,
            headquartered in Jakarta. We operate the Toka Tindung Gold Mine in North Sulawesi.
          </p>
          <p className="mt-4 text-xs text-[#8A8A8A]">
            Recruitment portal — built to support the Company's mission of placing the right people in the right positions.
          </p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-3">
            Careers
          </div>
          <ul className="space-y-2 text-sm text-[#525252]">
            <li><a href="/" className="hover:text-[#A89968]">Open positions</a></li>
            <li><a href="/login" className="hover:text-[#A89968]">Sign in / Apply</a></li>
            <li><a href="https://archiindonesia.com/career/" target="_blank" rel="noreferrer" className="hover:text-[#A89968]">About working with us</a></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8A8A8A] mb-3">
            Contact
          </div>
          <ul className="space-y-2 text-sm text-[#525252]">
            <li>PT Archi Indonesia Tbk</li>
            <li>Headquarters: Jakarta</li>
            <li>Toka Tindung Site: North Sulawesi</li>
            <li><a href="mailto:hrd@archi.co.id" className="hover:text-[#A89968]">hrd@archi.co.id</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-[#E8E5DC]">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-4 text-xs text-[#8A8A8A] flex justify-between flex-col sm:flex-row gap-2">
          <span>© {new Date().getFullYear()} PT Archi Indonesia Tbk. All rights reserved.</span>
          <span className="font-mono">recruitment.archi · v1.0</span>
        </div>
      </div>
    </footer>
  );
}
