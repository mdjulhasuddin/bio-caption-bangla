import { useEffect, useMemo, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import useReducedMotion from "@/hooks/useReducedMotion";

/**
 * Lite mode aims to improve Core Web Vitals on low-end devices by reducing
 * animation + DOM work above-the-fold.
 */
export function useLiteMode() {
  const isMobile = useIsMobile();
  const prefersReducedMotion = useReducedMotion();
  const [saveData, setSaveData] = useState(false);

  useEffect(() => {
    // Network Information API (supported in Chromium)
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; addEventListener?: any; removeEventListener?: any } }).connection;
    const update = () => setSaveData(!!conn?.saveData);
    update();

    if (conn?.addEventListener) conn.addEventListener("change", update);
    return () => {
      if (conn?.removeEventListener) conn.removeEventListener("change", update);
    };
  }, []);

  const isLowEndDevice = useMemo(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
    const mem = nav.deviceMemory ?? 8;
    const cores = nav.hardwareConcurrency ?? 8;
    return mem <= 4 || cores <= 4;
  }, []);

  return prefersReducedMotion || isMobile || saveData || isLowEndDevice;
}

export default useLiteMode;
