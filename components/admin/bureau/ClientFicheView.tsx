"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClientDrawer } from "@/components/admin/bureau/ClientsView";
import { CourseDrawer, StatutChip, type DrawerState } from "@/components/admin/bureau/CourseDrawer";
import { CLE_PRESET_DEVIS, type DevisPreset } from "@/components/admin/bureau/DevisEditor";
import { DevisChip } from "@/components/admin/bureau/DevisListView";
import { FactureChip } from "@/components/admin/bureau/FacturesView";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { eur, heure, jourCourt } from "@/components/admin/bureau/format";
import { STATUTS, initiales, nomClient, type ClientMini } from "@/lib/admin-courses-shared";
import type { ClientFiche } from "@/lib/clients";
import { ajouterNoteJournal, enregistrerNotes, supprimerNoteJournal } from "@/app/admin/clients/actions";

const moisAnnee = (iso: string) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date(iso));
const dateJournal = (iso: string) => {
  const d = new Date(iso);
  return jourCourt(iso) + (d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : "");
};

type Evenement = { date: string; texte: React.ReactNode; noteId?: string; href?: string };

export function ClientFicheView({ c, clients }: { c: ClientFiche; clients: ClientMini[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [edition, setEdition] = useState(false);
  const [notes, setNotes] = useState(c.notesClient ?? "");
  const [note, setNote] = useState("");
  const [info, setInfo] = useState<string>();

  const s = c.stats;
  const mini: ClientMini = { id: c.id, name: c.name, email: c.email, telephone: c.telephone, societe: c.societe, notesClient: c.notesClient };

  const evenements: Evenement[] = [
    ...c.journal.map((n) => ({ date: n.date, texte: <i>« {n.texte} »</i>, noteId: n.id })),
    ...c.courses.map((x) => ({
      date: x.dateHeure,
      texte: (
        <>
          Course n° {x.numero} · {x.arrivee.split(",")[0]} · {x.montant != null ? eur(x.montant) : "sans prix"} · {STATUTS[x.statut].toLowerCase()}
        </>
      ),
    })),
    ...c.devis.map((d) => ({ date: d.createdAt, texte: <>Devis {d.reference} · {eur(d.totalCents)}</>, href: `/admin/devis/${d.id}` })),
    ...c.factures.map((f) => ({ date: f.emiseLe, texte: <>{f.type === "AVOIR" ? "Avoir" : "Facture"} {f.reference} · {eur(f.totalCents)}</>, href: `/admin/factures/${f.id}` })),
    { date: c.createdAt, texte: c.compteEnLigne ? "Compte créé sur le site" : "Fiche créée" },
  ].sort((a, b) => b.date.localeCompare(a.date));

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string, apres?: () => void) =>
    start(async () => {
      setInfo(undefined);
      const r = await fn();
      if (!r.ok) return setInfo(r.error);
      if (ok) setInfo(ok);
      apres?.();
      router.refresh();
    });

  const nouveauDevis = () => {
    const preset: DevisPreset = { clientId: c.id, depart: c.adresseHabituelle ?? undefined };
    sessionStorage.setItem(CLE_PRESET_DEVIS, JSON.stringify(preset));
    router.push("/admin/devis/nouveau");
  };

  return (
    <>
      <PageHead title={<>{nomClient(mini)}</>}>
        <Link className="b-btn ghost" href="/admin/clients">
          ‹ Tous les clients
        </Link>
        <button type="button" className="b-btn line" onClick={() => setDrawer({ mode: "creer", preset: { clientId: c.id, depart: c.adresseHabituelle ?? undefined } })}>
          + Course
        </button>
        <button type="button" className="b-btn line" onClick={nouveauDevis}>
          + Devis
        </button>
        <button type="button" className="b-btn ghost" onClick={() => setEdition(true)}>
          Modifier
        </button>
      </PageHead>
      <div className="b-page">
        <div className="b-client">
          <section className="b-card">
            <div className="b-card-b">
              <div className="b-who">
                <div className="b-avatar lg">{initiales(mini)}</div>
                <div>
                  <h2 className="b-client-nom">{nomClient(mini)}</h2>
                  <span className="b-muted">{c.societe ?? "Particulier"}</span>
                </div>
              </div>
              {c.etiquettes.length ? (
                <div style={{ marginTop: 12 }}>
                  {c.etiquettes.map((t) => (
                    <span key={t} className="b-tag">
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="b-sect">Coordonnées</div>
              <div className="b-row">
                <span>Téléphone</span>
                <b className="num">{c.telephone ? <a href={`tel:${c.telephone}`}>{c.telephone}</a> : "—"}</b>
              </div>
              <div className="b-row">
                <span>E-mail</span>
                <b>{c.email ? <a href={`mailto:${c.email}`}>{c.email}</a> : "—"}</b>
              </div>
              <div className="b-row">
                <span>Adresse habituelle</span>
                <b>{c.adresseHabituelle ?? "—"}</b>
              </div>
              {c.adresseFacturation ? (
                <div className="b-row">
                  <span>Facturation</span>
                  <b style={{ whiteSpace: "pre-line" }}>{c.adresseFacturation}</b>
                </div>
              ) : null}
              <div className="b-row">
                <span>Client depuis</span>
                <b>{moisAnnee(c.createdAt)}</b>
              </div>
              <div className="b-row">
                <span>Compte en ligne</span>
                <b>{c.compteEnLigne ? "oui" : "non"}</b>
              </div>

              <div className="b-sect">Préférences &amp; notes</div>
              <div className="b-f">
                <textarea aria-label="Préférences et notes" className="b-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. aime le calme, eau plate, toujours en avance" />
              </div>
              <div className="b-actions-row" style={{ marginTop: 8, alignItems: "center" }}>
                <button type="button" className="b-btn ghost sm" disabled={pending || notes === (c.notesClient ?? "")} onClick={() => run(() => enregistrerNotes(c.id, notes), "Notes enregistrées.")}>
                  Enregistrer les notes
                </button>
                {info ? (
                  <span className="b-hint-sm" role="status" style={{ margin: 0 }}>
                    {info}
                  </span>
                ) : null}
              </div>
            </div>
          </section>

          <div>
            <div className="b-kpis" style={{ marginBottom: 0 }}>
              <div className="b-card b-kpi">
                <span>Courses réalisées</span>
                <b>{s.courses}</b>
                <small>{s.prochaine ? `prochaine le ${jourCourt(s.prochaine)}` : "aucune à venir"}</small>
              </div>
              <div className="b-card b-kpi">
                <span>CA cumulé</span>
                <b>{eur(s.ca)}</b>
                <small>TTC, courses terminées</small>
              </div>
              <div className="b-card b-kpi">
                <span>Panier moyen</span>
                <b>{s.courses ? eur(Math.round(s.ca / s.courses)) : "—"}</b>
                <small>{s.derniere ? `dernière le ${jourCourt(s.derniere)}` : "pas encore de course"}</small>
              </div>
              <div className="b-card b-kpi">
                <span>{s.du ? "Reste dû" : "Fréquence"}</span>
                <b className={s.du ? "b-down" : ""}>{s.du ? eur(s.du) : s.frequenceJours ? `tous les ${s.frequenceJours} j` : "—"}</b>
                <small>{s.du ? "sur les courses terminées" : s.frequenceJours ? "en moyenne" : "à partir de 2 courses"}</small>
              </div>
            </div>

            <div className="b-grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", alignItems: "start" }}>
              <section className="b-card">
                <div className="b-card-h">
                  <h3>Courses</h3>
                  <small>{c.courses.length}</small>
                </div>
                <div className="b-card-b" style={{ paddingTop: 4 }}>
                  {c.courses.length ? (
                    c.courses.slice(0, 10).map((x) => (
                      <button key={x.id} type="button" className="b-run" onClick={() => setDrawer({ mode: "voir", course: x })}>
                        <span className="h">
                          {heure(x.dateHeure)}
                          <small>{dateJournal(x.dateHeure)}</small>
                        </span>
                        <span className="w">
                          {x.depart.split(",")[0]} → {x.arrivee.split(",")[0]}
                          <small>
                            n° {x.numero}
                            {x.facture ? ` · ${x.facture.reference}` : ""}
                          </small>
                        </span>
                        <span className="p">
                          {x.montant != null ? eur(x.montant) : "—"}
                          <div>
                            <StatutChip course={x} />
                          </div>
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="b-empty">Aucune course.</div>
                  )}
                  {c.courses.length > 10 ? <p className="b-hint-sm">Les 10 plus récentes sur {c.courses.length}.</p> : null}
                </div>
              </section>

              <section className="b-card">
                <div className="b-card-h">
                  <h3>Journal</h3>
                  <small>appels, notes, historique</small>
                </div>
                <div className="b-card-b">
                  <form
                    className="b-journal-saisie"
                    onSubmit={(e) => {
                      e.preventDefault();
                      run(() => ajouterNoteJournal(c.id, note), undefined, () => setNote(""));
                    }}
                  >
                    <input className="b-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ajouter une note d’appel…" aria-label="Nouvelle note" maxLength={1000} />
                    <button type="submit" className="b-btn sm" disabled={pending || !note.trim()}>
                      Ajouter
                    </button>
                  </form>
                  <ol className="b-journal">
                    {evenements.slice(0, 30).map((e, i) => (
                      <li key={e.noteId ?? `${e.date}-${i}`}>
                        <small>{dateJournal(e.date)}</small>
                        <span>{e.href ? <Link href={e.href}>{e.texte}</Link> : e.texte}</span>
                        {e.noteId ? (
                          <button type="button" className="b-x sm" aria-label="Supprimer la note" disabled={pending} onClick={() => run(() => supprimerNoteJournal(e.noteId as string))}>
                            ×
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            </div>

            {c.devis.length || c.factures.length ? (
              <div className="b-grid" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", alignItems: "start" }}>
                <section className="b-card">
                  <div className="b-card-h">
                    <h3>Devis</h3>
                    <small>{c.devis.length}</small>
                  </div>
                  <div className="b-card-b" style={{ paddingTop: 0 }}>
                    {c.devis.length ? (
                      c.devis.slice(0, 8).map((d) => (
                        <Link key={d.id} href={`/admin/devis/${d.id}`} className="b-ligne-doc">
                          <span className="num">{d.reference}</span>
                          <span className="b-muted">{jourCourt(d.createdAt)}</span>
                          <span className="num">{eur(d.totalCents)}</span>
                          <DevisChip devis={d} />
                        </Link>
                      ))
                    ) : (
                      <div className="b-empty">Aucun devis.</div>
                    )}
                  </div>
                </section>
                <section className="b-card">
                  <div className="b-card-h">
                    <h3>Factures</h3>
                    <small>{c.factures.length}</small>
                  </div>
                  <div className="b-card-b" style={{ paddingTop: 0 }}>
                    {c.factures.length ? (
                      c.factures.slice(0, 8).map((f) => (
                        <Link key={f.id} href={`/admin/factures/${f.id}`} className="b-ligne-doc">
                          <span className="num">{f.reference}</span>
                          <span className="b-muted">{jourCourt(f.emiseLe)}</span>
                          <span className="num">{eur(f.totalCents)}</span>
                          <FactureChip f={f} />
                        </Link>
                      ))
                    ) : (
                      <div className="b-empty">Aucune facture.</div>
                    )}
                  </div>
                </section>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <CourseDrawer state={drawer} clients={clients} onChange={(st) => { setDrawer(st); if (!st) router.refresh(); }} />
      {edition ? (
        <ClientDrawer
          client={{
            id: c.id,
            name: c.name,
            telephone: c.telephone,
            email: c.email,
            societe: c.societe,
            adresseHabituelle: c.adresseHabituelle,
            adresseFacturation: c.adresseFacturation,
            etiquettes: c.etiquettes,
            notesClient: c.notesClient,
            supprimable: !c.courses.length && !c.devis.length && !c.factures.length && !c.compteEnLigne,
          }}
          onClose={() => setEdition(false)}
        />
      ) : null}
    </>
  );
}
