import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, User, LayoutDashboard, Search } from "lucide-react";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header data-testid="site-header" className="archi-band sticky top-0 z-40 border-b border-[#8C7E55]/40">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 h-20 flex items-center justify-between">
        <Link to="/" data-testid="header-logo" className="flex items-center gap-3 group">
          <img
            src="/brand/logo-archi-full.webp"
            alt="Archi Indonesia"
            className="h-12 w-auto brightness-0 invert"
          />
        </Link>

        <nav className="hidden md:flex items-center gap-10 text-sm font-medium text-white/90">
          <Link to="/" data-testid="nav-jobs" className="hover:text-white transition-colors">
            Career
          </Link>
          {user && user.role === "applicant" && (
            <Link to="/dashboard" data-testid="nav-dashboard" className="hover:text-white transition-colors">
              My Applications
            </Link>
          )}
          {user && user.role === "applicant" && (
            <Link to="/profile" data-testid="nav-profile" className="hover:text-white transition-colors">
              My Profile
            </Link>
          )}
          {user && user.role === "admin" && (
            <Link to="/admin" data-testid="nav-admin" className="hover:text-white transition-colors">
              Admin
            </Link>
          )}
          <Link to="/" data-testid="nav-search" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
            <Search size={14} /> Browse Jobs
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span data-testid="user-name" className="hidden sm:inline text-sm text-white/85">
                <User size={14} className="inline mr-1" /> {user.name}
              </span>
              {user.role === "admin" && (
                <Button
                  data-testid="header-admin-btn"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/admin")}
                  className="hidden sm:inline-flex bg-transparent border-white/40 text-white hover:bg-white hover:text-[#A89968]"
                >
                  <LayoutDashboard size={14} /> Dashboard
                </Button>
              )}
              <Button
                data-testid="header-logout-btn"
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <LogOut size={14} /> Logout
              </Button>
            </>
          ) : (
            <>
              <Button
                data-testid="header-login-btn"
                variant="ghost"
                size="sm"
                onClick={() => navigate("/login")}
                className="text-white hover:bg-white/10 hover:text-white"
              >
                Sign in
              </Button>
              <Button
                data-testid="header-register-btn"
                size="sm"
                onClick={() => navigate("/login?mode=register")}
                className="bg-white text-[#A89968] hover:bg-[#FAF9F6] hover:text-[#8C7E55] rounded-sm"
              >
                Create account
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
