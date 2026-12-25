import { Coquille } from "@/components/layout/maitre/Coquille";
import { TarifsProvider } from "@/components/providers/TarifsProvider";
import { chargerTarifs } from "@/lib/reglages";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // tarifs réglés dans l'admin, pour les estimations calculées dans le navigateur
  const tarifs = await chargerTarifs();
  return (
    <Coquille>
      <TarifsProvider tarifs={tarifs}>{children}</TarifsProvider>
    </Coquille>
  );
}
