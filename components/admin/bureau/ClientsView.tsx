"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PageHead } from "@/components/admin/bureau/Sidebar";
import { eur, jourCourt } from "@/components/admin/bureau/format";
import { initiales, nomClient } from "@/lib/admin-courses-shared";
import type { ClientLigne } from "@/lib/clients";
import { enregistrerClient, supprimerClient } from "@/app/admin/clients/actions";

export function ClientsView({ clients }: { clients: ClientLigne[] }) {
  const router = useRouter();
  const [type, setType] = useState<"" | "particulier" | "pro">("");
  const [etiquette, setEtiquette] = useState("");
  const [q, setQ] = useState("");
  const [creation, setCreation] = useState(false);

  const etiquettes = useMemo(() => Array.from(new Set(clients.flatMap((c) => c.etiquettes))).sort((a, b) => a.localeCompare(b)), [clients]);
  const liste = clients.filter((c) => {
    if (type === "pro" && !c.societe) return false;
    if (type === "particulier" && c.societe) return false;
    if (etiquette && !c.etiquettes.includes(etiquette)) return false;
    if (!q.trim()) return true;
    return `${c.name ?? ""} ${c.societe ?? ""} ${c.email ?? ""} ${c.telephone ?? ""}`.toLowerCase().includes(q.trim().toLowerCase());
  });

  const actifs = clients.filter((c) => c.stats.derniere && Date.now() - new Date(c.stats.derniere).getTime() < 90 * 864e5).length;
  const ca = clients.reduce((s, c) => s + c.stats.ca, 0);
  const du = clients.reduce((s, c) => s + c.stats.du, 0);
  const fideles = clients.filter((c) => c.stats.courses >= 3).length;
  const ouvrir = (id: string) => router.push(`/admin/clients/${id}`);

  return (
    <>
      <PageHead title={<>Les <i>clients</i></>}>
        <a className="b-btn ghost" href="/admin/clients/export">
          Exporter (CSV)
        </a>
        <button type="button" className="b-btn" onClick={() => setCreation(true)}>
          + Nouveau client
        </button>
      </PageHead>
      <div className="b-page">
        <div className="b-kpis">
          <div className="b-card b-kpi">
            <span>Clients</span>
            <b>{clients.length}</b>
            <small>{actifs} actif{actifs > 1 ? "s" : ""} sur les 90 derniers jours</small>
          </div>
          <div className="b-card b-kpi">
            <span>Chiffre d’affaires cumulé</span>
            <b>{eur(ca)}</b>
            <small>courses terminées, TTC</small>
          </div>
          <div className="b-card b-kpi">
            <span>Clients fidèles</span>
            <b>{fideles}</b>
            <small>3 courses ou plus</small>
          </div>
          <div className="b-card b-kpi">
            <span>Reste dû</span>
            <b className={du ? "b-down" : ""}>{eur(du)}</b>
            <small>sur les courses terminées</small>
          </div>
        </div>

        <div className="b-toolbar">
          <div className="b-seg" role="tablist" aria-label="Type de client">
            {(
              [
                ["", "Tous"],
                ["particulier", "Particuliers"],
                ["pro", "Professionnels"],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={type === k} className={type === k ? "on" : ""} onClick={() => setType(k)}>
                {l}
              </button>
            ))}
          </div>
          {etiquettes.map((t) => (
            <button key={t} type="button" className={`b-tag b-tag-btn ${etiquette === t ? "on" : ""}`} aria-pressed={etiquette === t} onClick={() => setEtiquette(etiquette === t ? "" : t)}>
              {t}
            </button>
          ))}
          <input className="b-input" placeholder="Nom, société, téléphone…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher un client" />
        </div>

        <div className="b-card">
          {liste.length ? (
            <div className="b-scroll-x">
              <table className="b-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Contact</th>
                    <th>Étiquettes</th>
                    <th className="r">Courses</th>
                    <th className="r">CA cumulé</th>
                    <th>Dernière course</th>
                    <th>Prochaine</th>
                  </tr>
                </thead>
                <tbody>
                  {liste.map((c) => (
                    <tr key={c.id} className="click" tabIndex={0} onClick={() => ouvrir(c.id)} onKeyDown={(e) => e.key === "Enter" && ouvrir(c.id)}>
                      <td>
                        <div className="b-who">
                          <div className="b-avatar">{initiales({ ...c, notesClient: null })}</div>
                          <div>
                            {nomClient({ ...c, notesClient: null })}
                            <small>{c.societe ?? "Particulier"}</small>
                          </div>
                        </div>
                      </td>
                      <td className="num">
                        {c.telephone ?? "—"}
                        <small>{c.email ?? ""}</small>
                      </td>
                      <td>
                        {c.etiquettes.map((t) => (
                          <span key={t} className="b-tag">
                            {t}
                          </span>
                        ))}
                      </td>
                      <td className="r num">{c.stats.courses}</td>
                      <td className="r num">
                        {eur(c.stats.ca)}
                        {c.stats.du ? <small className="b-down">{eur(c.stats.du)} dû</small> : null}
                      </td>
                      <td>{c.stats.derniere ? jourCourt(c.stats.derniere) : "—"}</td>
                      <td>{c.stats.prochaine ? jourCourt(c.stats.prochaine) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="b-table-foot">
                {liste.length} client{liste.length > 1 ? "s" : ""} · {eur(liste.reduce((s, c) => s + c.stats.ca, 0))}
              </div>
            </div>
          ) : (
            <div className="b-empty">{clients.length ? "Aucun client pour ces filtres." : "Pas encore de client. Ils apparaissent ici dès leur première réservation, ou ajoutez-en un."}</div>
          )}
        </div>
      </div>
      {creation ? <ClientDrawer client={null} onClose={() => setCreation(false)} /> : null}
    </>
  );
}

export type ClientEditable = {
  id: string;
  name: string | null;
  telephone: string | null;
  email: string | null;
  societe: string | null;
  adresseHabituelle: string | null;
  adresseFacturation: string | null;
  etiquettes: string[];
  notesClient: string | null;
  supprimable: boolean;
};

export function ClientDrawer({ client, onClose }: { client: ClientEditable | null; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [arme, setArme] = useState(false);
  const [f, setF] = useState({
    name: client?.name ?? "",
    telephone: client?.telephone ?? "",
    email: client?.email ?? "",
    societe: client?.societe ?? "",
    adresseHabituelle: client?.adresseHabituelle ?? "",
    adresseFacturation: client?.adresseFacturation ?? "",
    etiquettes: client?.etiquettes.join(", ") ?? "",
    notesClient: client?.notesClient ?? "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((s) => ({ ...s, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const enregistrer = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      setError(undefined);
      const res = await enregistrerClient(client?.id ?? null, f);
      if (!res.ok) return setError(res.error);
      onClose();
      if (!client && res.id) router.push(`/admin/clients/${res.id}`);
      router.refresh();
    });
  };
  const supprimer = () =>
    start(async () => {
      if (!client) return;
      const res = await supprimerClient(client.id);
      if (!res.ok) return setError(res.error);
      router.push("/admin/clients");
      router.refresh();
    });

  return (
    <>
      <div className="b-scrim" onClick={onClose} aria-hidden />
      <form className="b-drawer" role="dialog" aria-modal="true" aria-labelledby="cl-titre" onSubmit={enregistrer}>
        <div className="b-drawer-h">
          <h3 id="cl-titre">{client ? "Modifier le client" : "Nouveau client"}</h3>
          <button type="button" className="b-x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
        <div className="b-drawer-b b-fg">
          <div className="b-f">
            <label htmlFor="cl-nom">Nom</label>
            <input id="cl-nom" value={f.name} onChange={set("name")} placeholder="Prénom Nom" required />
          </div>
          <div className="b-fg c2">
            <div className="b-f">
              <label htmlFor="cl-tel">Téléphone</label>
              <input id="cl-tel" type="tel" value={f.telephone} onChange={set("telephone")} />
            </div>
            <div className="b-f">
              <label htmlFor="cl-mail">E-mail</label>
              <input id="cl-mail" type="email" value={f.email} onChange={set("email")} />
            </div>
          </div>
          <div className="b-f">
            <label htmlFor="cl-soc">Société</label>
            <input id="cl-soc" value={f.societe} onChange={set("societe")} />
            <span className="hint">Renseignée, le client est traité en professionnel (délai de paiement, mentions B2B).</span>
          </div>
          <div className="b-f">
            <label htmlFor="cl-adr">Adresse habituelle</label>
            <input id="cl-adr" value={f.adresseHabituelle} onChange={set("adresseHabituelle")} placeholder="Reprise comme départ des nouvelles courses" />
          </div>
          <div className="b-f">
            <label htmlFor="cl-fact">Adresse de facturation</label>
            <textarea id="cl-fact" value={f.adresseFacturation} onChange={set("adresseFacturation")} />
          </div>
          <div className="b-f">
            <label htmlFor="cl-tags">Étiquettes, séparées par des virgules</label>
            <input id="cl-tags" value={f.etiquettes} onChange={set("etiquettes")} placeholder="fidèle, VIP, siège enfant…" />
          </div>
          <div className="b-f">
            <label htmlFor="cl-notes">Préférences</label>
            <textarea id="cl-notes" value={f.notesClient} onChange={set("notesClient")} placeholder="Ex. aime le calme, eau plate, toujours en avance" />
          </div>
          {error ? (
            <div className="b-error" role="alert">
              {error}
            </div>
          ) : null}
        </div>
        <div className="b-drawer-f">
          {client?.supprimable ? (
            arme ? (
              <button type="button" className="b-btn danger" disabled={pending} onClick={supprimer}>
                Confirmer la suppression
              </button>
            ) : (
              <button type="button" className="b-btn ghost" onClick={() => setArme(true)}>
                Supprimer
              </button>
            )
          ) : (
            <button type="button" className="b-btn ghost" onClick={onClose}>
              Annuler
            </button>
          )}
          <button type="submit" className="b-btn" disabled={pending}>
            {pending ? "…" : "Enregistrer"}
          </button>
        </div>
      </form>
    </>
  );
}
