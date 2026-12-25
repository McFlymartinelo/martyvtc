import { Coquille } from "@/components/layout/maitre/Coquille";
import { TarifsProvider } from "@/components/providers/TarifsProvider";
import { chargerTarifs } from "@/lib/reglages";

/** L'accueil, au style « chauffeur de maître » (passe graphique C). */
export default async function AccueilLayout({ children }: { children: React.ReactNode }) {
  const tarifs = await chargerTarifs();
  return (
    <Coquille>
      <TarifsProvider tarifs={tarifs}>
        <div className="accueil">{children}</div>
      </TarifsProvider>
    </Coquille>
  );
}
