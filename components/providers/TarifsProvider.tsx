"use client";

import { createContext, useContext } from "react";
import { TARIFS_DEFAUT, type Tarifs } from "@/lib/reglages-shared";

const TarifsContext = createContext<Tarifs>(TARIFS_DEFAUT);

/** Fournit aux composants client les tarifs en vigueur, lus côté serveur. */
export function TarifsProvider({ tarifs, children }: { tarifs: Tarifs; children: React.ReactNode }) {
  return <TarifsContext.Provider value={tarifs}>{children}</TarifsContext.Provider>;
}

export function useTarifs() {
  return useContext(TarifsContext);
}
