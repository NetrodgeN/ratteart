"use client";

import { createContext, useContext } from "react";

/** Открыть работу в просмотре по её индексу в списке PortfolioViewer */
export const PortfolioViewerContext = createContext<((index: number) => void) | null>(null);

export function useOpenWork() {
  const open = useContext(PortfolioViewerContext);
  if (!open) throw new Error("useOpenWork работает только внутри <PortfolioViewer>");
  return open;
}
