import { useEffect, useState, type FormEvent } from "react";
import { GraduationCap, Sun, Moon } from "lucide-react";
import { apiFetch, authStorage } from "../api/client";
import {
  authResponseSchema,
  loginSchema,
  registerSchema,
} from "../schemas/classroom";

interface Props {
  onSuccess: (user: { userId: number; name: string; email: string }) => void;
}

const UI_THEME_KEY = "classroom_ui_theme";

export function AuthPage({ onSuccess }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem(UI_THEME_KEY);
    return saved ? saved === "dark" : false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem(UI_THEME_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed =
      mode === "register"
        ? registerSchema.safeParse({ name, email, password })
        : loginSchema.safeParse({ email, password });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const data = await apiFetch(endpoint, authResponseSchema, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      authStorage.setToken(data.token);
      onSuccess({ userId: data.userId, name: data.name, email: data.email });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="h-16 px-6 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-md bg-emerald-600 flex items-center justify-center text-white">
            <GraduationCap className="w-5 h-5" />
          </div>
          <span className="text-[21px] font-normal tracking-tight">Classroom</span>
        </div>

        <button
          type="button"
          onClick={() => setIsDark((d) => !d)}
          className="p-2.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-md rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 space-y-4 shadow-sm"
        >
          <div className="space-y-1">
            <h1 className="text-2xl font-normal">
              {mode === "login" ? "Sign in" : "Create account"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {mode === "login"
                ? "Use your Classroom account to continue"
                : "Register to create or join classes"}
            </p>
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-200">
              {error}
            </p>
          )}

          {mode === "register" && (
            <input
              type="text"
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#f4f6f9] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0b57d0]"
            />
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg bg-[#f4f6f9] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0b57d0]"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg bg-[#f4f6f9] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0b57d0]"
          />

          <button
            disabled={loading}
            className="w-full rounded-full bg-[#0b57d0] hover:bg-blue-700 disabled:opacity-50 py-2.5 text-sm font-medium text-white transition-colors"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Create account"}
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode((m) => (m === "login" ? "register" : "login"));
            }}
            className="w-full text-sm font-medium text-[#0b57d0] dark:text-sky-400 hover:underline pt-1"
          >
            {mode === "login"
              ? "Need an account? Create one"
              : "Already have an account? Sign in"}
          </button>
        </form>
      </main>
    </div>
  );
}