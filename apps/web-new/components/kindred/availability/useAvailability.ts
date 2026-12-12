import { useEffect, useState } from "react";
import { apiUrl } from "../../api";

export const shifts = [
  { id: "morning", label: "Morning", start: "6 AM", end: "2 PM" },
  { id: "late", label: "Late", start: "2 PM", end: "10 PM" },
  { id: "night", label: "Night", start: "10 PM", end: "6 AM" },
] as const;
export type ShiftId = (typeof shifts)[number]["id"];
type Slots = Record<string, ShiftId[]>;
const endpoint = `${apiUrl}/profile/shift-availability`;
const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const add = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
const monday = (d: Date) => add(d, -((d.getDay() + 6) % 7));
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function seed(day: Date): ShiftId[] {
  switch (day.getDay()) {
    case 0: case 6: return [];
    case 3: case 4: return ["morning", "late"];
    default: return ["morning"];
  }
}

export function useAvailability(token: string) {
  const today = new Date();
  const [week, setWeek] = useState(() => monday(new Date()));
  const [saved, setSaved] = useState<Slots | null>(null);
  const [edits, setEdits] = useState<Slots>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const res = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store" });
        if (!res.ok) throw new Error();
        const { slots } = await res.json();
        if (!slots || typeof slots !== "object" || Array.isArray(slots)) throw new Error();
        if (!controller.signal.aborted) setSaved(slots);
      } catch {
        if (!controller.signal.aborted) setError("Unable to load availability.");
      }
    }
    void load();
    return () => controller.abort();
  }, [token, attempt]);

  const days = Array.from({ length: 7 }, (_, i) => add(week, i));
  const getShifts = (day: Date) => edits[key(day)] ?? saved?.[key(day)] ?? seed(day);
  const isPast = (day: Date) => key(day) < key(today);
  const weekShiftCount = days.reduce((count, day) => count + getShifts(day).length, 0);

  function edit(updates: [Date, ShiftId[]][]) {
    setError("");
    setEdits(prev => {
      const next = { ...prev };
      for (const [day, values] of updates) {
        if (isPast(day)) continue;
        const original = saved?.[key(day)] ?? seed(day);
        if (original.length === values.length && original.every(s => values.includes(s))) delete next[key(day)];
        else next[key(day)] = values;
      }
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(endpoint, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ slots: edits }),
      });
      if (!res.ok) throw new Error();
      setSaved(prev => ({ ...prev, ...edits }));
      setEdits({});
      return true;
    } catch {
      setError("Unable to save availability. Your changes are still here.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    days, getShifts, isPast, isToday: (d: Date) => key(d) === key(today),
    weekLabel: `${shortDate(week)} \u2013 ${shortDate(days[6])} ${days[6].getFullYear()}`,
    isCurrentWeek: key(week) === key(monday(today)),
    prevWeek: () => setWeek(add(week, -7)), nextWeek: () => setWeek(add(week, 7)), goToday: () => setWeek(monday(today)),
    weekShiftCount, weekHours: weekShiftCount * 8,
    toggle(day: Date, shift: ShiftId) {
      const current = getShifts(day);
      edit([[day, current.includes(shift) ? current.filter(s => s !== shift) : [...current, shift]]]);
    },
    toggleDay: (day: Date) => edit([[day, getShifts(day).length === 3 ? [] : shifts.map(s => s.id)]]),
    clearWeek: () => edit(days.map(d => [d, []])),
    copyToNextWeek() {
      edit(days.map(d => [add(d, 7), getShifts(d)]));
      setWeek(add(week, 7));
    },
    dirty: Object.keys(edits).length > 0, save, discard: () => { setEdits({}); setError(""); },
    saving, error, ready: saved !== null, retry: () => { setError(""); setAttempt(n => n + 1); },
  };
}
