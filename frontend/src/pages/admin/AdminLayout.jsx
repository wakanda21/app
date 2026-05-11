import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LayoutDashboard, Briefcase, Users, LogOut } from "lucide-react";

const NAV = [
  { to: "/admin", end: true, label: "Overview", icon: LayoutDashboard, testid: "admin-nav-overview" },
  { to: "/admin/jobs", label: "Jobs", icon: Briefcase, testid: "admin-nav-jobs" },
  { to: "/admin/applications", label: "Applications", icon: Users, testid: "admin-nav-applications" },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] min-h-[calc(100vh-4rem)]">
      <aside data-testid="admin-sidebar" className="border-r border-gray-200 bg-[#FAFAFA] p-6">
        <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-4">
          Admin Console
        </div>
        <nav className="grid gap-1">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              data-testid={n.testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#A89968] text-white"
                    : "text-gray-700 hover:bg-white hover:text-[#A89968]"
                }`
              }
            >
              <n.icon size={16} />
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-10 border-t border-gray-200 pt-4 text-xs text-gray-500">
          <div className="font-medium text-gray-700">{user?.name}</div>
          <div className="truncate">{user?.email}</div>
          <button
            data-testid="admin-sidebar-logout"
            onClick={onLogout}
            className="mt-3 inline-flex items-center gap-1 text-gray-500 hover:text-[#A89968]"
          >
            <LogOut size={12} /> Sign out
          </button>
        </div>
      </aside>
      <main className="p-6 lg:p-10 bg-white">
        <Outlet />
      </main>
    </div>
  );
}
