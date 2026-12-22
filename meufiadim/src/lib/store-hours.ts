export type DayKey = "sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat";

export const DAY_KEYS: DayKey[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

export const DAY_LABELS: Record<DayKey, string> = {
  sun: "Domingo",
  mon: "Segunda",
  tue: "Terça",
  wed: "Quarta",
  thu: "Quinta",
  fri: "Sexta",
  sat: "Sábado",
};

export interface TimeInterval {
  open: string;  // "HH:mm"
  close: string; // "HH:mm" (pode ser <= open para atravessar meia-noite)
}

export interface DaySchedule {
  closed: boolean;
  intervals: TimeInterval[];
}

export type WeeklySchedule = Record<DayKey, DaySchedule>;

export interface StoreHoliday {
  date: string; // "YYYY-MM-DD"
  label?: string;
  closed: boolean;
}

export interface ManualOverride {
  mode: "open" | "closed";
  setAt: string;       // ISO timestamp
  until: string | null; // ISO timestamp da próxima mudança programada
}

export interface StoreHoursConfig {
  enabled: boolean;
  weekly: WeeklySchedule;
  holidays: StoreHoliday[];
  override?: ManualOverride | null;
}

export interface EvaluatedStoreStatus {
  isOpen: boolean;
  mode: "auto" | "override_open" | "override_closed" | "manual";
  reason: string | null;
  nextOpenLabel: string | null;
  overrideUntil: string | null;
}

export const DEFAULT_WEEKLY_SCHEDULE: WeeklySchedule = {
  sun: { closed: true, intervals: [] },
  mon: { closed: false, intervals: [{ open: "08:00", close: "18:00" }] },
  tue: { closed: false, intervals: [{ open: "08:00", close: "18:00" }] },
  wed: { closed: false, intervals: [{ open: "08:00", close: "18:00" }] },
  thu: { closed: false, intervals: [{ open: "08:00", close: "18:00" }] },
  fri: { closed: false, intervals: [{ open: "08:00", close: "18:00" }] },
  sat: { closed: false, intervals: [{ open: "08:00", close: "13:00" }] },
};

export const DEFAULT_STORE_HOURS_CONFIG: StoreHoursConfig = {
  enabled: false,
  weekly: DEFAULT_WEEKLY_SCHEDULE,
  holidays: [],
  override: null,
};

function parseMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function getSaoPauloParts(date: Date) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const hourRaw = Number(get("hour"));
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(get("minute"));
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayIndex = weekdayMap[get("weekday")] ?? 0;
  const dateStr = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return {
    dateStr,
    dayIndex,
    dayKey: DAY_KEYS[dayIndex],
    minutesNow: hour * 60 + minute,
  };
}

function addDaysDateStr(dateStr: string, days: number): { dateStr: string; dayIndex: number; dayKey: DayKey } {
  const d = new Date(`${dateStr}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  const nextStr = d.toISOString().slice(0, 10);
  const dayIndex = d.getUTCDay();
  return { dateStr: nextStr, dayIndex, dayKey: DAY_KEYS[dayIndex] };
}

function isHolidayClosed(holidays: StoreHoliday[], dateStr: string): StoreHoliday | null {
  const hit = (holidays || []).find((h) => h && h.date === dateStr && h.closed !== false);
  return hit || null;
}

function isOpenAtSchedulePoint(
  config: StoreHoursConfig,
  dateStr: string,
  dayIndex: number,
  minutesNow: number
): { open: boolean; holidayLabel?: string | null } {
  const todayHoliday = isHolidayClosed(config.holidays, dateStr);
  const todayKey = DAY_KEYS[dayIndex];

  // 1. Verifica intervalos de ontem que atravessam a meia-noite (ex: 18:00 -> 02:00)
  const prevInfo = addDaysDateStr(dateStr, -1);
  if (!isHolidayClosed(config.holidays, prevInfo.dateStr)) {
    const prevSchedule = config.weekly?.[prevInfo.dayKey];
    if (prevSchedule && !prevSchedule.closed) {
      for (const iv of prevSchedule.intervals || []) {
        const start = parseMinutes(iv.open);
        const end = parseMinutes(iv.close);
        if (start === null || end === null) continue;
        if (end <= start && minutesNow < end) {
          return { open: true };
        }
      }
    }
  }

  // 2. Se hoje é feriado/folga fechada, está fechada
  if (todayHoliday) {
    return { open: false, holidayLabel: todayHoliday.label || "Folga/feriado" };
  }

  // 3. Verifica intervalos de hoje
  const todaySchedule = config.weekly?.[todayKey];
  if (!todaySchedule || todaySchedule.closed) {
    return { open: false };
  }

  for (const iv of todaySchedule.intervals || []) {
    const start = parseMinutes(iv.open);
    const end = parseMinutes(iv.close);
    if (start === null || end === null) continue;
    if (end > start) {
      if (minutesNow >= start && minutesNow < end) return { open: true };
    } else {
      // Atravessa a meia-noite: aberto de `start` até 23:59
      if (minutesNow >= start) return { open: true };
    }
  }

  return { open: false };
}

function formatOpenLabel(offsetDays: number, dayKey: DayKey, openTime: string): string {
  const hh = openTime.replace(/^0/, "").replace(":00", "h");
  if (offsetDays === 0) return `Abre hoje às ${hh}`;
  if (offsetDays === 1) return `Abre amanhã às ${hh}`;
  return `Abre ${DAY_LABELS[dayKey].toLowerCase()} às ${hh}`;
}

function findNextOpenLabel(config: StoreHoursConfig, dateStr: string, minutesNow: number): string | null {
  for (let offset = 0; offset <= 7; offset++) {
    const info = addDaysDateStr(dateStr, offset);
    if (isHolidayClosed(config.holidays, info.dateStr)) continue;
    const daySched = config.weekly?.[info.dayKey];
    if (!daySched || daySched.closed || !Array.isArray(daySched.intervals)) continue;

    const sorted = [...daySched.intervals]
      .map((iv) => ({ open: iv.open, start: parseMinutes(iv.open) }))
      .filter((iv) => iv.start !== null)
      .sort((a, b) => (a.start as number) - (b.start as number));

    for (const iv of sorted) {
      if (offset === 0 && (iv.start as number) <= minutesNow) continue;
      return formatOpenLabel(offset, info.dayKey, iv.open);
    }
  }
  return null;
}

/**
 * Calcula o ISO timestamp aproximado da próxima mudança automática (abertura ou fechamento)
 * para expirar o botão manual "Fechar agora" / "Abrir agora".
 */
export function computeNextTransitionIso(
  config: StoreHoursConfig,
  now: Date = new Date()
): string | null {
  if (!config?.enabled) return null;
  const baseParts = getSaoPauloParts(now);
  const currentOpen = isOpenAtSchedulePoint(
    config,
    baseParts.dateStr,
    baseParts.dayIndex,
    baseParts.minutesNow
  ).open;

  // Avança em blocos de 15 min pelos próximos 7 dias
  const maxSteps = 7 * 24 * 4;
  for (let i = 1; i <= maxSteps; i++) {
    const probe = new Date(now.getTime() + i * 15 * 60 * 1000);
    const p = getSaoPauloParts(probe);
    const probeOpen = isOpenAtSchedulePoint(config, p.dateStr, p.dayIndex, p.minutesNow).open;
    if (probeOpen !== currentOpen) {
      return probe.toISOString();
    }
  }
  return null;
}

/**
 * Avalia o status oficial de abertura da loja no fuso America/Sao_Paulo.
 * Lojas sem agenda configurada continuam funcionando normalmente pelo botão manual.
 */
export function evaluateStoreOpenStatus(params: {
  config?: StoreHoursConfig | null;
  fallbackIsOpen?: boolean;
  now?: Date;
}): EvaluatedStoreStatus {
  const { config, fallbackIsOpen = true, now = new Date() } = params;

  if (!config || !config.enabled) {
    return {
      isOpen: Boolean(fallbackIsOpen),
      mode: "manual",
      reason: null,
      nextOpenLabel: null,
      overrideUntil: null,
    };
  }

  const parts = getSaoPauloParts(now);
  const nextOpenLabel = findNextOpenLabel(config, parts.dateStr, parts.minutesNow);

  // Override manual ("Fechar agora" / "Abrir agora") válido até a próxima mudança da agenda
  if (config.override && (config.override.mode === "open" || config.override.mode === "closed")) {
    const untilMs = config.override.until ? new Date(config.override.until).getTime() : null;
    if (!untilMs || untilMs > now.getTime()) {
      const isOpenOverride = config.override.mode === "open";
      return {
        isOpen: isOpenOverride,
        mode: isOpenOverride ? "override_open" : "override_closed",
        reason: isOpenOverride
          ? "Aberta manualmente pelo lojista"
          : "Fechada manualmente pelo lojista",
        nextOpenLabel: isOpenOverride ? null : nextOpenLabel,
        overrideUntil: config.override.until || null,
      };
    }
  }

  const auto = isOpenAtSchedulePoint(config, parts.dateStr, parts.dayIndex, parts.minutesNow);
  return {
    isOpen: auto.open,
    mode: "auto",
    reason: auto.open ? null : auto.holidayLabel || "Fora do horário de funcionamento",
    nextOpenLabel: auto.open ? null : nextOpenLabel,
    overrideUntil: null,
  };
}
