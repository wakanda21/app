import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, User, LayoutDashboard, Briefcase } from "lucide-react";

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header
      data-testid="site-header"
      className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-gray-200"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-12 h-16 flex items-center justify-between">
        <Link
          to="/"
          data-testid="header-logo"
          className="flex items-center gap-2 group"
        >
          <span className="w-8 h-8 bg-[#002FA7] flex items-center justify-center">
            <Briefcase className="text-white" size={18} />
          </span>
          <span className="font-display font-black text-xl tracking-tight">
            HIRE<span className="text-[#FF6B00]">.</span>FLOW
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
          <Link to="/" data-testid="nav-jobs" className="hover:text-[#002FA7] transition-colors">
            Jobs
          </Link>
          {user && user.role === "applicant" && (
            <Link to="/dashboard" data-testid="nav-dashboard" className="hover:text-[#002FA7] transition-colors">
              My Applications
            </Link>
          )}
          {user && user.role === "admin" && (
            <Link to="/admin" data-testid="nav-admin" className="hover:text-[#002FA7] transition-colors">
              Admin
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <span data-testid="user-name" className="hidden sm:inline text-sm text-gray-600">
                <User size={14} className="inline mr-1" /> {user.name}
              </span>
              {user.role === "admin" && (
                <Button
                  data-testid="header-admin-btn"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/admin")}
                  className="hidden sm:inline-flex"
                >
                  <LayoutDashboard size={14} /> Dashboard
                </Button>
              )}
              <Button
                data-testid="header-logout-btn"
                variant="ghost"
                size="sm"
                onClick={handleLogout}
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
              >
                Sign in
              </Button>
              <Button
                data-testid="header-register-btn"
                size="sm"
                onClick={() => navigate("/login?mode=register")}
                className="bg-[#002FA7] text-white hover:bg-[#002480] hover:text-white rounded-md"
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
