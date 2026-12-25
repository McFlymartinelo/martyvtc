"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { zodResolver } from "@hookform/resolvers/zod";
import { addMinutes, format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Car,
  Clock,
  Info,
  Minus,
  Plane,
  Plus,
  UserRound,
} from "lucide-react";
import { aeroports, zones, type AeroportId, type ZoneId } from "@/config/tarifs";
import { useTarifs } from "@/components/providers/TarifsProvider";
import { brand } from "@/config/brand";
import { estimerDevis, labelZone, type TypeCourse } from "@/lib/quote";
import { formatEuros } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { OptionRow } from "@/components/ui/OptionRow";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { AvailabilityCalendar } from "@/components/reservation/AvailabilityCalendar";
import { QuoteCard } from "@/components/reservation/QuoteCard";
import { Button, IconButton, Input, Select, Textarea } from "@/src/aura/react";
import { cn } from "@/lib/utils";

const DRAFT_KEY = "marty-reservation-draft";

const formSchema = z
  .object({
    typeCourse: z.enum(["ville", "aeroport", "disposition"]),
    zoneDepart: z.string(),
    zoneArrivee: z.string(),
    depart: z.string().optional(),
    arrivee: z.string().optional(),
    nombrePassagers: z.coerce.number().int().min(1).max(6),
    commentaire: z.string().max(500).optional(),
    heuresDisposition: z.coerce.number().int().min(3).max(16),
    aeroport: z.enum(["cdg", "orly", "beauvais"]),
    direction: z.enum(["depuis", "vers"]),
    zoneVille: z.enum(["paris", "banlieue"]),
    numeroVol: z.string().max(12).optional(),
    terminal: z.string().max(20).optional(),
    heureAtterrissage: z.string().optional(),
    attenteApresVol: z.boolean(),
    siegeEnfant: z.boolean(),
    pourAutrui: z.boolean(),
    passagerNom: z.string().max(80).optional(),
    passagerTelephone: z.string().max(20).optional(),
  })
  .superRefine((data, ctx) => {
    const adresse = (value: string | undefined, path: "depart" | "arrivee", message: string) => {
      if (!value || value.trim().length < 3) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message, path: [path] });
      }
    };

    if (data.typeCourse === "ville") {
      adresse(data.depart, "depart", "Indiquez l'adresse de départ.");
      adresse(data.arrivee, "arrivee", "Indiquez l'adresse d'arrivée.");
    }

    if (data.typeCourse === "disposition") {
      adresse(data.depart, "depart", "Indiquez l'adresse de prise en charge.");
    }

    if (data.typeCourse === "aeroport") {
      if (data.direction === "depuis") {
        adresse(data.arrivee, "arrivee", "Indiquez l'adresse côté ville.");
      } else {
        adresse(data.depart, "depart", "Indiquez l'adresse de prise en charge.");
      }
      if (!data.numeroVol || data.numeroVol.trim().length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Indiquez le numéro de vol.", path: ["numeroVol"] });
      }
    }

    if (data.pourAutrui) {
      if (!data.passagerNom || data.passagerNom.trim().length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Nom du passager requis.", path: ["passagerNom"] });
      }
      if (!data.passagerTelephone || data.passagerTelephone.trim().length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Téléphone du passager requis.",
          path: ["passagerTelephone"],
        });
      }
    }
  });

type FormValues = z.infer<typeof formSchema>;

const TYPES: Array<{ id: TypeCourse; label: string; text: string; icon: typeof Car }> = [
  { id: "ville", label: "Ville", text: "Paris & banlieue", icon: Car },
  { id: "aeroport", label: "Aéroport", text: "CDG · Orly · Beauvais", icon: Plane },
  { id: "disposition", label: "À disposition", text: "Dès 3 heures", icon: Clock },
];

const STEPS = ["Trajet", "Créneau", "Récapitulatif"];

const slide = {
  enter: (direction: number) => ({ x: direction > 0 ? 28 : -28, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -28 : 28, opacity: 0 }),
};

function asType(value?: string | null): TypeCourse {
  if (value === "aeroport" || value === "disposition" || value === "ville") return value;
  return "ville";
}

function asZone(value: string | null, allowed: ZoneId[], fallback: ZoneId): ZoneId {
  return allowed.includes(value as ZoneId) ? (value as ZoneId) : fallback;
}

export function ReservationWizard() {
  const tarifs = useTarifs();
  const router = useRouter();
  const params = useSearchParams();
  const { status } = useSession();

  const slot = params.get("slot");
  const initialType = asType(params.get("type"));
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [dateHeure, setDateHeure] = useState<string | undefined>(() =>
    slot && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(slot) ? slot : undefined,
  );
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onTouched",
    defaultValues: {
      typeCourse: initialType,
      zoneDepart: asZone(params.get("from"), zones.map((zone) => zone.id), "paris"),
      zoneArrivee: asZone(params.get("to"), zones.map((zone) => zone.id), "paris"),
      depart: "",
      arrivee: "",
      nombrePassagers: 1,
      commentaire: "",
      heuresDisposition: Number(params.get("h")) >= 3 ? Number(params.get("h")) : 3,
      aeroport: asZone(params.get("air"), [...aeroports], "cdg") as AeroportId,
      direction: params.get("dir") === "vers" ? "vers" : "depuis",
      zoneVille: params.get("ville") === "banlieue" ? "banlieue" : "paris",
      numeroVol: "",
      terminal: "",
      heureAtterrissage: "",
      attenteApresVol: initialType === "aeroport",
      siegeEnfant: false,
      pourAutrui: false,
      passagerNom: "",
      passagerTelephone: "",
    },
  });

  const values = useWatch({ control: form.control });
  const typeCourse = (values.typeCourse ?? "ville") as TypeCourse;
  const pourAutrui = Boolean(values.pourAutrui);
  const siegeEnfant = Boolean(values.siegeEnfant);
  const attenteApresVol = Boolean(values.attenteApresVol);

  // Reprise du brouillon après connexion. On lit l'URL directement : au premier
  // rendu, useSearchParams peut être vide le temps de l'hydratation.
  useEffect(() => {
    const resume = new URLSearchParams(window.location.search).get("resume");
    if (resume !== "1") return;
    try {
      const raw = window.sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw) as { values?: FormValues; dateHeure?: string; step?: number };
      if (draft.values) form.reset(draft.values);
      if (draft.dateHeure) setDateHeure(draft.dateHeure);
      if (typeof draft.step === "number") setStep(Math.min(2, Math.max(0, draft.step)));
    } catch {
      window.sessionStorage.removeItem(DRAFT_KEY);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zonesEffectives = useMemo(() => {
    if (typeCourse === "aeroport") {
      const airport = (values.aeroport ?? "cdg") as ZoneId;
      const city = (values.zoneVille ?? "paris") as ZoneId;
      return values.direction === "vers"
        ? { zoneDepart: city, zoneArrivee: airport }
        : { zoneDepart: airport, zoneArrivee: city };
    }
    return {
      zoneDepart: (values.zoneDepart ?? "paris") as ZoneId,
      zoneArrivee: (values.zoneArrivee ?? "paris") as ZoneId,
    };
  }, [typeCourse, values.aeroport, values.direction, values.zoneArrivee, values.zoneDepart, values.zoneVille]);

  const quote = useMemo(
    () =>
      estimerDevis({
        typeCourse,
        ...zonesEffectives,
        dateHeure,
        heuresDisposition: values.heuresDisposition,
        siegeEnfant,
      }, tarifs),
    [dateHeure, siegeEnfant, tarifs, typeCourse, values.heuresDisposition, zonesEffectives],
  );

  const pickupConseil = useMemo(() => {
    if (typeCourse !== "aeroport" || !attenteApresVol || !values.heureAtterrissage || !dateHeure) return null;
    const jour = dateHeure.slice(0, 10);
    const landing = parseISO(`${jour}T${values.heureAtterrissage}:00`);
    if (Number.isNaN(landing.getTime())) return null;
    return addMinutes(landing, 45);
  }, [attenteApresVol, dateHeure, typeCourse, values.heureAtterrissage]);

  const go = (next: number) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
    setError(undefined);
  };

  const resolveAddresses = (data: FormValues) => {
    if (data.typeCourse === "aeroport") {
      const airLabel = `${labelZone(data.aeroport as AeroportId)}${data.terminal ? ` T${data.terminal}` : ""}`;
      const ville = (data.direction === "depuis" ? data.arrivee : data.depart) || labelZone(data.zoneVille as ZoneId);
      if (data.direction === "depuis") {
        return { depart: airLabel, arrivee: ville };
      }
      return { depart: ville, arrivee: airLabel };
    }
    if (data.typeCourse === "disposition") {
      return {
        depart: data.depart || labelZone(data.zoneDepart as ZoneId),
        arrivee: `Disposition · ${data.heuresDisposition} h`,
      };
    }
    return {
      depart: data.depart || labelZone(data.zoneDepart as ZoneId),
      arrivee: data.arrivee || labelZone(data.zoneArrivee as ZoneId),
    };
  };

  const nextStep = async () => {
    const valid = await form.trigger();
    if (!valid) {
      const first = Object.keys(form.formState.errors)[0] as keyof FormValues | undefined;
      if (first) form.setFocus(first);
      setError("Vérifiez les champs signalés.");
      return;
    }
    go(1);
  };

  const goToLogin = () => {
    try {
      window.sessionStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ values: form.getValues(), dateHeure, step: 2 }),
      );
    } catch {
      /* stockage indisponible */
    }
    router.push(`/connexion?callbackUrl=${encodeURIComponent("/reservation?resume=1")}`);
  };

  const submit = form.handleSubmit(async (data) => {
    if (!dateHeure) {
      setError("Choisissez un créneau.");
      go(1);
      return;
    }
    if (status !== "authenticated") {
      goToLogin();
      return;
    }

    const { depart, arrivee } = resolveAddresses(data);
    const extras = [
      data.numeroVol && `Vol ${data.numeroVol}`,
      data.terminal && `Terminal ${data.terminal}`,
      data.heureAtterrissage && `Atterrissage ${data.heureAtterrissage}`,
      data.typeCourse === "aeroport" && data.attenteApresVol && "Prise en charge +45 min",
      data.siegeEnfant && "Siège enfant",
      data.pourAutrui && `Passager : ${data.passagerNom} (${data.passagerTelephone})`,
    ]
      .filter(Boolean)
      .join(" · ");

    setPending(true);
    setError(undefined);

    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          typeCourse: data.typeCourse,
          zoneDepart: zonesEffectives.zoneDepart,
          zoneArrivee: zonesEffectives.zoneArrivee,
          depart,
          arrivee,
          // Date locale Paris, convertie côté serveur (pas de dérive de fuseau).
          dateHeure,
          nombrePassagers: data.nombrePassagers,
          commentaire: [data.commentaire, extras].filter(Boolean).join(" — "),
          heuresDisposition: data.heuresDisposition,
          numeroVol: data.numeroVol,
          terminal: data.terminal,
          heureAtterrissage: data.heureAtterrissage,
          attenteApresVol: data.attenteApresVol,
          siegeEnfant: data.siegeEnfant,
          pourAutrui: data.pourAutrui,
          passagerNom: data.passagerNom,
          passagerTelephone: data.passagerTelephone,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        checkoutUrl?: string;
        redirectUrl?: string;
        reservationId?: string;
      };

      if (!response.ok) {
        setError(payload.error ?? "Impossible d'enregistrer la réservation.");
        return;
      }

      window.sessionStorage.removeItem(DRAFT_KEY);

      if (payload.checkoutUrl) {
        window.location.assign(payload.checkoutUrl);
        return;
      }

      router.push(payload.redirectUrl ?? `/reservation/confirmation?id=${payload.reservationId}`);
      router.refresh();
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setPending(false);
    }
  });

  const whatsappMessage = `Bonjour ${brand.prenom}, je voudrais ${quote.label} pour ${formatEuros(quote.totalCents)}.`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="order-1 min-w-0">
        <div className="rounded-[22px] border border-line bg-surface p-5 sm:p-6">
          <ol className="grid grid-cols-3 gap-2" aria-label="Étapes de réservation">
            {STEPS.map((label, index) => {
              const active = index === step;
              const done = index < step;
              return (
                <li key={label}>
                  <button
                    type="button"
                    onClick={() => {
                      if (index < step) go(index);
                    }}
                    disabled={index > step}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex w-full flex-col items-start gap-1 rounded-xl border px-3 py-2 text-left transition-colors",
                      active && "border-accent/50 bg-accent/5",
                      done && "border-line hover:border-line-strong",
                      !active && !done && "border-line opacity-60",
                    )}
                  >
                    <span className={cn("text-[10px] font-semibold uppercase tracking-[0.16em]", active ? "text-accent" : "muted")}>
                      0{index + 1}
                    </span>
                    <span className="text-xs font-semibold sm:text-sm">{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-surface-raised px-4 py-3 lg:hidden">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Estimation</span>
            <span className="font-display text-xl font-semibold tracking-[-0.03em] tabular-nums">
              {formatEuros(quote.totalCents)}
            </span>
          </div>

          <form onSubmit={submit} className="mt-6">
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              {step === 0 ? (
                <motion.div
                  key="trajet"
                  custom={direction}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="grid gap-5"
                >
                  <div className="grid grid-cols-3 gap-2">
                    {TYPES.map((type) => (
                      <button
                        key={type.id}
                        type="button"
                        onClick={() => {
                          form.setValue("typeCourse", type.id, { shouldValidate: true });
                          if (type.id === "aeroport") form.setValue("attenteApresVol", true);
                        }}
                        aria-pressed={typeCourse === type.id}
                        className={cn(
                          "rounded-2xl border p-3 text-left transition-colors",
                          typeCourse === type.id
                            ? "border-accent bg-accent text-accent-fg"
                            : "border-line bg-surface hover:border-line-strong",
                        )}
                      >
                        <type.icon className="h-4 w-4" aria-hidden />
                        <p className="mt-2 text-sm font-semibold">{type.label}</p>
                        <p className={cn("text-[11px]", typeCourse === type.id ? "text-accent-fg/70" : "muted")}>
                          {type.text}
                        </p>
                      </button>
                    ))}
                  </div>

                  {typeCourse === "ville" ? (
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Zone de départ"
                          value={(values.zoneDepart ?? "paris") as ZoneId}
                          onChange={(event) => form.setValue("zoneDepart", event.target.value)}
                        >
                          {zones.map((zone) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.label}
                            </option>
                          ))}
                        </Select>
                        <Select
                          label="Zone d'arrivée"
                          value={(values.zoneArrivee ?? "paris") as ZoneId}
                          onChange={(event) => form.setValue("zoneArrivee", event.target.value)}
                        >
                          {zones.map((zone) => (
                            <option key={zone.id} value={zone.id}>
                              {zone.label}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Input
                        label="Adresse de départ"
                        placeholder="Rue, gare, hôtel…"
                        autoComplete="street-address"
                        error={form.formState.errors.depart?.message}
                        {...form.register("depart")}
                      />
                      <Input
                        label="Adresse d'arrivée"
                        placeholder="Destination"
                        autoComplete="off"
                        error={form.formState.errors.arrivee?.message}
                        {...form.register("arrivee")}
                      />
                    </div>
                  ) : null}

                  {typeCourse === "aeroport" ? (
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 gap-2">
                        {(["depuis", "vers"] as const).map((value) => (
                          <button
                            key={value}
                            type="button"
                            onClick={() => form.setValue("direction", value, { shouldValidate: true })}
                            aria-pressed={values.direction === value}
                            className={cn(
                              "min-h-11 rounded-full border px-3 text-sm font-semibold transition-colors",
                              values.direction === value
                                ? "border-accent bg-accent text-accent-fg"
                                : "border-line bg-surface hover:border-line-strong",
                            )}
                          >
                            {value === "depuis" ? "Depuis l'aéroport" : "Vers l'aéroport"}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Aéroport"
                          value={(values.aeroport ?? "cdg") as AeroportId}
                          onChange={(event) => form.setValue("aeroport", event.target.value as AeroportId)}
                        >
                          {aeroports.map((airport) => (
                            <option key={airport} value={airport}>
                              {labelZone(airport)}
                            </option>
                          ))}
                        </Select>
                        <Select
                          label="Côté ville"
                          value={(values.zoneVille ?? "paris") as "paris" | "banlieue"}
                          onChange={(event) => form.setValue("zoneVille", event.target.value as "paris" | "banlieue")}
                        >
                          <option value="paris">Paris</option>
                          <option value="banlieue">Banlieue</option>
                        </Select>
                      </div>

                      <Input
                        label="Adresse à Paris / banlieue"
                        placeholder="Hôtel, domicile, gare…"
                        autoComplete="street-address"
                        error={
                          values.direction === "depuis"
                            ? form.formState.errors.arrivee?.message
                            : form.formState.errors.depart?.message
                        }
                        {...form.register(values.direction === "depuis" ? "arrivee" : "depart")}
                      />

                      <div className="grid gap-3 sm:grid-cols-3">
                        <Input
                          label="N° de vol"
                          placeholder="AF1234"
                          autoCapitalize="characters"
                          error={form.formState.errors.numeroVol?.message}
                          {...form.register("numeroVol")}
                        />
                        <Input label="Terminal" placeholder="2E" {...form.register("terminal")} />
                        <Input label="Atterrissage" type="time" {...form.register("heureAtterrissage")} />
                      </div>

                      <OptionRow
                        id="attenteApresVol"
                        checked={attenteApresVol}
                        onChange={(checked) => form.setValue("attenteApresVol", checked)}
                        title="Prise en charge 45 min après l'atterrissage"
                        description="Je suis le vol, bagages inclus. Aucune attente facturée."
                      />
                    </div>
                  ) : null}

                  {typeCourse === "disposition" ? (
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 gap-3">
                        <Select
                          label="Zone"
                          value={(values.zoneDepart ?? "paris") as ZoneId}
                          onChange={(event) => {
                            form.setValue("zoneDepart", event.target.value);
                            form.setValue("zoneArrivee", event.target.value);
                          }}
                        >
                          <option value="paris">Paris</option>
                          <option value="banlieue">Banlieue</option>
                        </Select>
                        <Select
                          label="Durée"
                          value={values.heuresDisposition ?? 3}
                          onChange={(event) => form.setValue("heuresDisposition", Number(event.target.value))}
                        >
                          {Array.from({ length: 14 }, (_, index) => index + 3).map((value) => (
                            <option key={value} value={value}>
                              {value} heures
                            </option>
                          ))}
                        </Select>
                      </div>
                      <Input
                        label="Prise en charge"
                        placeholder="Adresse de départ"
                        autoComplete="street-address"
                        error={form.formState.errors.depart?.message}
                        {...form.register("depart")}
                      />
                      <p className="text-xs muted">
                        Minimum {tarifs.dispositionMinimumHeures} heures ·{" "}
                        {formatEuros(tarifs.dispositionHeureCents)} / h. Le chauffeur reste à votre disposition.
                      </p>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface-raised px-4 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <UserRound className="h-4 w-4 text-accent" aria-hidden />
                      <span className="font-semibold">Passagers</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <IconButton
                        label="Retirer un passager"
                        onClick={() => form.setValue("nombrePassagers", Math.max(1, Number(values.nombrePassagers ?? 1) - 1))}
                      >
                        <Minus className="h-4 w-4" />
                      </IconButton>
                      <span className="min-w-6 text-center font-display text-xl font-semibold tabular-nums">
                        {values.nombrePassagers ?? 1}
                      </span>
                      <IconButton
                        label="Ajouter un passager"
                        onClick={() => form.setValue("nombrePassagers", Math.min(6, Number(values.nombrePassagers ?? 1) + 1))}
                      >
                        <Plus className="h-4 w-4" />
                      </IconButton>
                    </div>
                  </div>

                  <OptionRow
                    id="siegeEnfant"
                    checked={siegeEnfant}
                    onChange={(checked) => form.setValue("siegeEnfant", checked)}
                    title="Siège enfant"
                    description="Gratuit, sur demande. Précisez l'âge si possible dans le commentaire."
                  />

                  <OptionRow
                    id="pourAutrui"
                    checked={pourAutrui}
                    onChange={(checked) => form.setValue("pourAutrui", checked)}
                    title="Réserver pour quelqu'un d'autre"
                    description="Vous payez, le passager est pris en charge."
                  />

                  {pourAutrui ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Input
                        label="Nom du passager"
                        error={form.formState.errors.passagerNom?.message}
                        {...form.register("passagerNom")}
                      />
                      <Input
                        label="Téléphone du passager"
                        type="tel"
                        inputMode="tel"
                        error={form.formState.errors.passagerTelephone?.message}
                        {...form.register("passagerTelephone")}
                      />
                    </div>
                  ) : null}

                  <Textarea
                    label="Commentaire (optionnel)"
                    rows={2}
                    placeholder="Consigne, code portail, numéro de train…"
                    {...form.register("commentaire")}
                  />

                  {error ? <Alert tone="danger">{error}</Alert> : null}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button type="button" onClick={() => void nextStep()} icon={<ArrowRight className="h-4 w-4" />}>
                      Choisir un créneau
                    </Button>
                    <WhatsAppButton message={whatsappMessage} />
                  </div>
                </motion.div>
              ) : null}

              {step === 1 ? (
                <motion.div
                  key="creneau"
                  custom={direction}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {pickupConseil ? (
                    <div className="mb-5 flex items-start gap-2 rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                      <p>
                        Créneau conseillé : <strong>{format(pickupConseil, "HH:mm")}</strong> (atterrissage{" "}
                        {values.heureAtterrissage} + 45 min).
                      </p>
                    </div>
                  ) : null}

                  <AvailabilityCalendar
                    trajet={{ typeCourse, ...zonesEffectives, heuresDisposition: Number(values.heuresDisposition) || 3 }}
                    value={dateHeure} onSelect={setDateHeure} />

                  {error ? <Alert tone="danger" className="mt-4">{error}</Alert> : null}

                  <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <Button type="button" variant="ghost" onClick={() => go(0)} icon={<ArrowLeft className="h-4 w-4" />}>
                      Retour
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        if (!dateHeure) {
                          setError("Choisissez une date et une heure.");
                          return;
                        }
                        go(2);
                      }}
                      disabled={!dateHeure}
                      icon={<ArrowRight className="h-4 w-4" />}
                    >
                      Voir le récapitulatif
                    </Button>
                  </div>
                </motion.div>
              ) : null}

              {step === 2 ? (
                <motion.div
                  key="recap"
                  custom={direction}
                  variants={slide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="grid gap-5"
                >
                  <dl className="grid gap-3 rounded-2xl border border-line bg-surface-raised p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Trajet</dt>
                      <dd className="mt-1 font-medium">
                        {resolveAddresses(values as FormValues).depart} → {resolveAddresses(values as FormValues).arrivee}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Quand</dt>
                      <dd className="mt-1 font-medium">
                        {dateHeure
                          ? format(parseISO(dateHeure), "EEEE d MMMM yyyy 'à' HH:mm", { locale: fr })
                          : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">Passagers</dt>
                      <dd className="mt-1 font-medium">
                        {values.nombrePassagers}
                        {siegeEnfant ? " · siège enfant" : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.16em] muted">
                        {brand.acomptePourcent < 100 ? `Acompte (${brand.acomptePourcent} %)` : "À régler"}
                      </dt>
                      <dd className="mt-1 font-display text-2xl font-semibold text-accent-strong">
                        {formatEuros(quote.aReglerCents)}
                      </dd>
                      {brand.acomptePourcent < 100 ? (
                        <p className="mt-0.5 text-xs muted">
                          Puis {formatEuros(quote.totalCents - quote.aReglerCents)} au chauffeur.
                        </p>
                      ) : null}
                    </div>
                  </dl>

                  {pourAutrui ? (
                    <p className="text-sm muted">
                      Passager : {values.passagerNom} · {values.passagerTelephone}
                    </p>
                  ) : null}

                  {values.numeroVol ? (
                    <p className="text-sm muted">
                      Vol {values.numeroVol}
                      {values.terminal ? ` · Terminal ${values.terminal}` : ""}
                      {attenteApresVol ? " · +45 min" : ""}
                    </p>
                  ) : null}

                  {status !== "authenticated" ? (
                    <Alert tone="warn">
                      Connectez-vous pour confirmer. Votre réservation en cours sera conservée.
                    </Alert>
                  ) : null}

                  {error ? <Alert tone="danger">{error}</Alert> : null}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button type="button" variant="ghost" onClick={() => go(1)} icon={<ArrowLeft className="h-4 w-4" />}>
                      Retour
                    </Button>
                    {status === "authenticated" ? (
                      <Button
                        type="submit"
                        loading={pending}
                        disabled={pending}
                        icon={<CalendarCheck className="h-4 w-4" />}
                      >
                        {brand.paiementAvantCourse ? "Payer et confirmer" : "Confirmer la réservation"}
                      </Button>
                    ) : (
                      <Button type="button" onClick={goToLogin} icon={<UserRound className="h-4 w-4" />}>
                        Se connecter pour confirmer
                      </Button>
                    )}
                  </div>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </form>
        </div>
      </div>

      <aside className="order-2 lg:sticky lg:top-24">
        <QuoteCard quote={quote} />
        <ButtonLink href="/contact" variant="ghost" size="sm" className="mt-3 w-full">
          Une question ? Me contacter
        </ButtonLink>
      </aside>
    </div>
  );
}
