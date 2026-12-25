"use client";

import { createContext, useContext } from "react";
import { ELECTRIQUE_DEFAUT, type Electrique } from "@/lib/vehicule-electrique";
import { TARIFS_DEFAUT, type Tarifs } from "@/lib/reglages-shared";

const TarifsContext = createContext<Tarifs>(TARIFS_DEFAUT);

/** Fournit aux composants client les tarifs en vigueur, lus côté serveur. */
export function TarifsProvider({ tarifs, children }: { tarifs: Tarifs; children: React.ReactNode }) {
  return <TarifsContext.Provider value={tarifs}>{children}</TarifsContext.Provider>;
}

export function useTarifs() {
  return useContext(TarifsContext);
}

const ElectriqueContext = createContext<Electrique>(ELECTRIQUE_DEFAUT);

/** Réglages du van électrique, pour le bureau (coûts et planning). */
export function ElectriqueProvider({ electrique, children }: { electrique: Electrique; children: React.ReactNode }) {
  return <ElectriqueContext.Provider value={electrique}>{children}</ElectriqueContext.Provider>;
}

export function useElectrique() {
  return useContext(ElectriqueContext);
}
