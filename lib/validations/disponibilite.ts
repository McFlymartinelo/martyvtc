import { z } from "zod";
import { zones } from "@/config/tarifs";

export const disponibiliteSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide."),
  heureDebut: z.string().regex(/^\d{2}:\d{2}$/, "Heure de début invalide."),
  heureFin: z.string().regex(/^\d{2}:\d{2}$/, "Heure de fin invalide."),
  estDisponible: z.boolean().default(true),
});

export const disponibiliteJourSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  ouvert: z.boolean(),
  creneaux: z
    .array(
      z.object({
        heureDebut: z.string().regex(/^\d{2}:\d{2}$/),
        heureFin: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .optional(),
});

const zoneId = z.enum(zones.map((zone) => zone.id) as [string, ...string[]]);

/** Trajet envisagé, passé dans l'URL du calendrier. */
export const trajetSchema = z.object({
  typeCourse: z.enum(["ville", "aeroport", "disposition"]),
  zoneDepart: zoneId,
  zoneArrivee: zoneId,
  heuresDisposition: z.coerce.number().int().min(1).max(16).optional(),
});

export type DisponibiliteInput = z.infer<typeof disponibiliteSchema>;
