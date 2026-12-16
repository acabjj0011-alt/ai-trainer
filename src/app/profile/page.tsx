"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, Save, User } from "lucide-react";
import { useTheme, type ThemeMode } from "@/components/ThemeProvider";

interface ProfileUser {
  id: number;
  email: string | null;
  name: string;
  telegramChatId: string | null;
  preferredTheme: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setName(data.user.name || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, preferredTheme: theme }),
    });
    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
      setStatusMsg("Настройки профиля сохранены.");
    } else {
      setStatusMsg("Не удалось сохранить настройки.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-[var(--text-muted)]">
        Загрузка профиля...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <User className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
        <h1 className="mt-3 text-lg font-semibold">Вы не авторизованы</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Войдите или создайте аккаунт, чтобы сохранять прогресс и личный план
          обучения.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-flex rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)]"
        >
          Перейти ко входу
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            Личный кабинет
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Управление профилем и темой оформления
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Выйти</span>
        </button>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Имя
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-secondary)]">
              Email
            </span>
            <div className="flex h-10 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--text-secondary)]">
              {user.email || "Не указан"}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-secondary)]">
            Тема интерфейса
          </span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "light", label: "Светлая" },
                { value: "dark", label: "Тёмная" },
                { value: "system", label: "Системная" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTheme(opt.value as ThemeMode)}
                className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  theme === opt.value
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-[var(--bg-page)] text-[var(--text-secondary)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {statusMsg ? (
          <p className="text-sm text-[var(--teal)]">{statusMsg}</p>
        ) : null}

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Save className="h-4 w-4" />
          <span>Сохранить изменения</span>
        </button>
      </form>
    </div>
  );
}
