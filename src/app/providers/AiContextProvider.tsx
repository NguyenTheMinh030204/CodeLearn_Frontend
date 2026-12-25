import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

export interface WorkspaceAiContext {
  problemId?: string;
  problemCode?: string;
  problemTitle?: string;
  languageId?: string;
  languageName?: string;
  codeSnapshot?: string;
  submitStatus?: string;
  submissionId?: string;
  lessonId?: string;
  lessonTitle?: string;
}

interface AiContextValue {
  context: WorkspaceAiContext;
  setAiContext: (next: WorkspaceAiContext) => void;
  clearAiContext: () => void;
}

const AiContext = createContext<AiContextValue | null>(null);

export function AiContextProvider({ children }: { children: ReactNode }) {
  const [context, setContext] = useState<WorkspaceAiContext>({});

  const setAiContext = useCallback((next: WorkspaceAiContext) => {
    setContext(next);
  }, []);

  const clearAiContext = useCallback(() => {
    setContext({});
  }, []);

  return (
    <AiContext.Provider value={{ context, setAiContext, clearAiContext }}>
      {children}
    </AiContext.Provider>
  );
}

export function useAiContext(): AiContextValue {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error('useAiContext phải được sử dụng bên trong AiContextProvider');
  return ctx;
}
