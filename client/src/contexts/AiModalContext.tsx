import { createContext, useContext, useState, type ReactNode } from "react";

interface AiModalContextValue {
  openAi: (prompt?: string) => void;
  closeAi: () => void;
  isAiOpen: boolean;
  aiPrompt: string | undefined;
}

const AiModalContext = createContext<AiModalContextValue | null>(null);

export function AiModalProvider({ children }: { children: ReactNode }) {
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState<string | undefined>(undefined);

  const openAi = (prompt?: string) => {
    setAiPrompt(prompt);
    setIsAiOpen(true);
  };

  const closeAi = () => {
    setIsAiOpen(false);
    setAiPrompt(undefined);
  };

  return (
    <AiModalContext.Provider value={{ openAi, closeAi, isAiOpen, aiPrompt }}>
      {children}
    </AiModalContext.Provider>
  );
}

export function useAiModal() {
  const ctx = useContext(AiModalContext);
  if (!ctx) throw new Error("useAiModal must be used inside AiModalProvider");
  return ctx;
}
