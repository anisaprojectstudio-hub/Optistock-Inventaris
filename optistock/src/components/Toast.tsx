"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

type Kind = "success" | "error" | "warn";
type Ctx = (message: string, kind?: Kind) => void;
const ToastCtx = createContext<Ctx>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; kind: Kind } | null>(null);

  const show = useCallback<Ctx>((message, kind = "success") => {
    const id = Date.now();
    setToast({ id, message, kind });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), kind === "warn" ? 6000 : 3000);
  }, []);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${
            toast.kind === "success" ? "bg-success" : toast.kind === "warn" ? "bg-warn" : "bg-danger"
          }`}
        >
          {toast.kind === "success" ? <CheckCircle2 size={18} /> : toast.kind === "warn" ? <AlertTriangle size={18} /> : <XCircle size={18} />}
          {toast.message}
        </div>
      )}
    </ToastCtx.Provider>
  );
}
