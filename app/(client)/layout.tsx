import { Coquille } from "@/components/layout/maitre/Coquille";

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return <Coquille>{children}</Coquille>;
}
