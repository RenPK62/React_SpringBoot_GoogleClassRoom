import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { authStorage } from "./api/client";
import { AuthPage } from "./components/UserPage";
import { DashboardPage } from "./components/DashboardPage";

const USER_KEY = "classroom_user";

const sessionUserSchema = z.object({
  userId: z.number(),
  name: z.string(),
  email: z.string().email(),
});

type SessionUser = z.infer<typeof sessionUserSchema>;

function loadInitialUser(): SessionUser | null {
  if (!authStorage.getToken()) return null;
  try {
    const raw = JSON.parse(localStorage.getItem(USER_KEY) ?? "null");
    const parsed = sessionUserSchema.safeParse(raw);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function App() {
  const [user, setUser] = useState<SessionUser | null>(loadInitialUser);

  function handleAuthSuccess(nextUser: SessionUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }

  const handleLogout = useCallback(() => {
    authStorage.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    authStorage.setUnauthorizedHandler(handleLogout);
    return () => authStorage.setUnauthorizedHandler(() => {});
  }, [handleLogout]);

  if (!user) {
    return <AuthPage onSuccess={handleAuthSuccess} />;
  }

  return <DashboardPage user={user} onLogout={handleLogout} />;
}

export default App;