"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type AmbientTone = "neutral" | "buy" | "sell" | "hold";

interface AmbientToneContextType {
  tone: AmbientTone;
  setTone: (tone: AmbientTone) => void;
}

const AmbientToneContext = createContext<AmbientToneContextType | undefined>(undefined);

export function AmbientToneProvider({ children }: { children: ReactNode }) {
  const [tone, setToneState] = useState<AmbientTone>("neutral");
  const setTone = useCallback((next: AmbientTone) => setToneState(next), []);

  return (
    <AmbientToneContext.Provider value={{ tone, setTone }}>
      {children}
    </AmbientToneContext.Provider>
  );
}

export function useAmbientTone(): AmbientToneContextType {
  const context = useContext(AmbientToneContext);
  if (!context) {
    throw new Error("useAmbientTone must be used within an AmbientToneProvider");
  }
  return context;
}
