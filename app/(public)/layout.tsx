import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { TarifsProvider } from "@/components/providers/TarifsProvider";
import { chargerTarifs } from "@/lib/reglages";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // tarifs réglés dans l'admin, pour les estimations calculées dans le navigateur
  const tarifs = await chargerTarifs();
  return (
    <>
      <SiteHeader />
      <main id="contenu" className="has-mobile-tabbar md:pb-0">
        <TarifsProvider tarifs={tarifs}>{children}</TarifsProvider>
      </main>
      <SiteFooter />
      <MobileTabBar />
    </>
  );
}
