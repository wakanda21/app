import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatApiError } from "@/lib/api";
import { toast } from "sonner";
import { Briefcase } from "lucide-react";

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialMode = params.get("mode") === "register" ? "register" : "login";
  const nextUrl = params.get("next");
  const [mode, setMode] = useState(initialMode);
  const { login, register, user } = useAuth();
  const [form, setForm] = useState({ email: "", password: "", name: "", phone: "" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      if (nextUrl) navigate(nextUrl);
      else if (user.role === "admin") navigate("/admin");
      else navigate("/dashboard");
    }
  }, [user, navigate, nextUrl]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        await login(form.email, form.password);
      } else {
        await register({
          email: form.email,
          password: form.password,
          name: form.name,
          phone: form.phone,
        });
      }
    } catch (err) {
      toast.error(formatApiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] grid grid-cols-1 lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="hidden lg:flex bg-[#A89968] text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <path d="M20 4 L36 36 H30 L26.5 28 H13.5 L10 36 H4 Z" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M16 22 L24 22" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
            <div>
              <div className="font-display font-bold text-xl">HireFlow</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-white/80">Recruitment Platform</div>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="text-xs uppercase tracking-[0.22em] text-white/80 mb-3">Welcome back</div>
          <h2 className="font-display font-bold text-4xl tracking-tight leading-tight">
            Hiring is hard.<br/>
            <span className="text-[#F5EFE2]">We make it easier.</span>
          </h2>
          <p className="mt-4 text-white/85 max-w-md leading-relaxed">
            Apply once, track everything. Or run your entire pipeline from a single, AI-augmented dashboard.
          </p>
        </div>
        <div className="relative text-xs text-white/70">© {new Date().getFullYear()} HireFlow</div>
      </div>

      <div className="flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-gray-500 mb-2">
            {mode === "login" ? "Sign in" : "Create account"}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight">
            {mode === "login" ? "Welcome back." : "Join HireFlow."}
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            {mode === "login"
              ? "Sign in to apply, track applications, or manage hiring."
              : "Create an applicant account to start applying."}
          </p>

          <form onSubmit={submit} className="mt-8 grid gap-4">
            {mode === "register" && (
              <>
                <div>
                  <Label className="font-semibold">Full name *</Label>
                  <Input
                    data-testid="auth-name-input"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1.5 h-11 border-gray-300 rounded-none"
                  />
                </div>
                <div>
                  <Label className="font-semibold">Phone</Label>
                  <Input
                    data-testid="auth-phone-input"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1.5 h-11 border-gray-300 rounded-none"
                  />
                </div>
              </>
            )}
            <div>
              <Label className="font-semibold">Email *</Label>
              <Input
                data-testid="auth-email-input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="mt-1.5 h-11 border-gray-300 rounded-none"
              />
            </div>
            <div>
              <Label className="font-semibold">Password *</Label>
              <Input
                data-testid="auth-password-input"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="mt-1.5 h-11 border-gray-300 rounded-none"
              />
            </div>

            <Button
              data-testid="auth-submit-btn"
              type="submit"
              disabled={busy}
              className="h-11 bg-[#A89968] text-white hover:bg-[#8C7E55] hover:text-white rounded-none mt-2"
            >
              {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="mt-6 text-sm text-gray-600 text-center">
            {mode === "login" ? (
              <>
                Don't have an account?{" "}
                <button
                  data-testid="auth-toggle-register"
                  type="button"
                  onClick={() => setMode("register")}
                  className="text-[#A89968] font-medium hover:underline"
                >
                  Create one
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  data-testid="auth-toggle-login"
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-[#A89968] font-medium hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </div>

          <div className="mt-8 border border-gray-200 p-4 text-xs text-gray-600 bg-[#FAFAFA]">
            <div className="font-semibold uppercase tracking-wider mb-1">Demo admin</div>
            <div>admin@erecruit.com / admin123</div>
          </div>
        </div>
      </div>
    </div>
  );
}
