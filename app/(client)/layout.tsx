import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="contenu" className="has-mobile-tabbar md:pb-0">
        {children}
      </main>
      <SiteFooter />
      <MobileTabBar />
    </>
  );
}
