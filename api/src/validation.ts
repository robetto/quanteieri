import { z } from "zod";
import { ICON_KEYS } from "./icons.js";

/** Data di calendario AAAA-MM-GG esistente (niente 31 febbraio). */
export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "formato AAAA-MM-GG")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "data inesistente");

export const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8, "almeno 8 caratteri").max(200),
  device: z.string().max(100).optional(),
});

const email = z.string().trim().toLowerCase().email().max(254);
const newPassword = z.string().min(8, "almeno 8 caratteri").max(200);

/** Cambio email: serve la password attuale. */
export const emailChange = z.object({ email, password: z.string().max(200) });

/** Cambio password: serve quella attuale. */
export const passwordChange = z.object({
  currentPassword: z.string().max(200),
  newPassword,
  device: z.string().max(100).optional(),
});

export const refreshBody = z.object({ refreshToken: z.string().min(1).max(200) });

export const anonymousBody = z.object({ device: z.string().max(100).optional() }).optional();

/** Quante righe (icona + nota) può avere al massimo un giorno. */
export const MAX_ITEMS_PER_DAY = 10;

/** Una riga del giorno: un'icona e, se si vuole, una nota. La stessa icona può comparire in più righe. */
const entryItem = z.object({
  icon: z.enum(ICON_KEYS),
  note: z
    .string()
    .trim()
    .max(500)
    .nullish()
    .transform((v) => (v ? v : null)),
});

export const entryBody = z.object({ items: z.array(entryItem).min(1).max(MAX_ITEMS_PER_DAY) });

/** Intervallo obbligatorio, al massimo 400 giorni (il calendario chiede un mese alla volta). */
export const range = z
  .object({ from: isoDate, to: isoDate })
  .refine((r) => r.from <= r.to, "from deve precedere to")
  .refine((r) => (Date.parse(r.to) - Date.parse(r.from)) / 864e5 <= 400, "intervallo massimo 400 giorni");

export const optionalRange = z
  .object({ from: isoDate.optional(), to: isoDate.optional() })
  .refine((r) => !r.from || !r.to || r.from <= r.to, "from deve precedere to");

export const settingsBody = z
  .record(z.string(), z.unknown())
  .refine((v) => JSON.stringify(v).length <= 10_000, "impostazioni troppo grandi");

/** Il giorno, nel fuso di chi usa il sito, in cui è stato aperto. */
export const visitBody = z.object({ date: isoDate });

export const dateParam = z.object({ date: isoDate });
