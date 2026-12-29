import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";

function ShellFallback() {
  return (
    <div className="min-h-dvh flex items-center justify-center bg-bg text-muted text-sm">
      Carregando painel...
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
