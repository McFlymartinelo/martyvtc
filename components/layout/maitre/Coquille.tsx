import { EnTete } from "@/components/layout/maitre/EnTete";
import { PiedDePage } from "@/components/layout/maitre/PiedDePage";

/** Coquille commune du site public au style C : en-tête, contenu, pied de page, barre mobile. */
export function Coquille({ children }: { children: React.ReactNode }) {
  return (
    <div className="maitre">
      <EnTete />
      <main id="contenu">{children}</main>
      <PiedDePage />
    </div>
  );
}
