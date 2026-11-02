"use client";

import { useEffect } from "react";

/**
 * Enregistre le service worker en production uniquement (évite les caches
 * fantômes pendant le développement). L'état hors ligne est géré par la page
 * /offline et le service worker, pas par un bandeau qui peut produire des
 * faux positifs (navigator.onLine n'est pas fiable sur tous les réseaux).
 */
export function PwaBridge() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Service worker : enregistrement impossible", error);
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
