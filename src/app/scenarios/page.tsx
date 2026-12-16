"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Play, Plus, Trash2 } from "lucide-react";
import {
  CLIENT_PERSONAS,
  SALES_FRAMEWORKS,
  SALES_INDUSTRIES,
} from "@/lib/ai/frameworks";

interface CustomScenario {
  id: number;
  direction: "sales" | "interview";
  title: string;
  industryOrDomain: string;
  frameworkOrFormat: string;
  productDescription: string;
  targetAudience: string;
  clientPersona: string | null;
  difficulty: string;
}

export default function ScenariosPage() {
  const router = useRouter();
  const [scenarios, setScenarios] = useState<CustomScenario[]>([]);
  const [title, setTitle] = useState("");
  const [direction, setDirection] = useState<"sales" | "interview">("sales");
  const [industry, setIndustry] = useState<string>(SALES_INDUSTRIES[0]);
  const [frameworkOrFormat, setFrameworkOrFormat] = useState("PAS");
  const [productDescription, setProductDescription] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [clientPersona, setClientPersona] = useState<string>(
    CLIENT_PERSONAS[0].id
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => {
    fetch("/api/scenarios")
      .then((r) => r.json())
      .then((d) => setScenarios(Array.isArray(d?.scenarios) ? d.scenarios : []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          direction,
          industryOrDomain: industry,
          frameworkOrFormat,
          productDescription,
          targetAudience,
          clientPersona: direction === "sales" ? clientPersona : null,
          difficulty: "middle",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Не удалось сохранить сценарий.");
        return;
      }
      setTitle("");
      setProductDescription("");
      setTargetAudience("");
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
    setScenarios((prev) => prev.filter((s) => s.id !== id));
  };

  const handleLaunch = async (sc: CustomScenario) => {
    const res = await fetch("/api/trainings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        direction: sc.direction,
        topic: sc.frameworkOrFormat,
        subFormat: sc.direction === "sales" ? "simulation" : "open",
        industryOrDomain: sc.industryOrDomain,
        clientPersona: sc.clientPersona,
        difficulty: sc.difficulty,
        customScenarioId: sc.id,
      }),
    });
    const data = await res.json();
    if (res.ok && data?.session?.id) {
      router.push(`/trainer/session/${data.session.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">
          Конструктор собственных сценариев
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Опишите свой продукт, услугу, целевую аудиторию и тренируйтесь на
          реальных рабочих кейсах.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
        >
          <h2 className="text-base font-semibold">Новый сценарий</h2>

          {error ? (
            <div className="rounded-lg border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-xs text-[var(--danger)]">
              {error}
            </div>
          ) : null}

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Название сценария (например: Продажа CRM автосервисам)"
            className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as "sales" | "interview")
              }
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
            >
              <option value="sales">Продажи и маркетинг</option>
              <option value="interview">Собеседование</option>
            </select>

            <select
              value={frameworkOrFormat}
              onChange={(e) => setFrameworkOrFormat(e.target.value)}
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
            >
              {SALES_FRAMEWORKS.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.code}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Сфера бизнеса"
            className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
          />

          <textarea
            rows={3}
            required
            value={productDescription}
            onChange={(e) => setProductDescription(e.target.value)}
            placeholder="Описание продукта, услуги, цены и ключевых преимуществ"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-sm"
          />

          <textarea
            rows={2}
            required
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            placeholder="Целевая аудитория и основные боли/возражения"
            className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-sm"
          />

          {direction === "sales" ? (
            <select
              value={clientPersona}
              onChange={(e) => setClientPersona(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 text-sm"
            >
              {CLIENT_PERSONAS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          ) : null}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>{saving ? "Сохранение..." : "Создать сценарий"}</span>
          </button>
        </form>

        <div className="space-y-3">
          <h2 className="text-base font-semibold">Сохранённые сценарии</h2>
          {scenarios.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">
              У вас пока нет собственных сценариев (для сохранения войдите в
              аккаунт).
            </div>
          ) : (
            scenarios.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      {sc.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {sc.industryOrDomain} · {sc.frameworkOrFormat}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLaunch(sc)}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      <Play className="h-3 w-3" />
                      <span>Запуск</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(sc.id)}
                      aria-label="Удалить сценарий"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  {sc.productDescription}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
