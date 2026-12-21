import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { AuthUserProvider } from "@/components/layout/auth-context";
import { Skeleton } from "@/components/ui/skeleton";
import { getOptionalServerUser } from "@/lib/auth/session";

function WorkspaceShellSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <div className="mx-auto flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-4 py-3 md:grid md:h-16 md:grid-cols-[1fr_minmax(0,580px)_1fr] md:gap-4 md:px-8 md:py-0">
        <Skeleton className="order-1 h-10 w-36" />
        <Skeleton className="order-3 h-10 w-full basis-full rounded-[10px] md:order-2 md:h-11 md:basis-auto" />
        <Skeleton className="order-2 h-9 w-9 justify-self-end rounded-full md:order-3" />
      </div>
      <div className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-7 md:px-10 md:py-10">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="mt-2 h-4 w-72" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-52 w-full rounded-[10px]" />
          <Skeleton className="h-52 w-full rounded-[10px]" />
          <Skeleton className="h-52 w-full rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedWorkspace({ children }: { children: ReactNode }) {
  const user = await getOptionalServerUser();
  if (!user) {
    redirect("/");
  }
  return (
    <AuthUserProvider user={user}>
      <AppShell>{children}</AppShell>
    </AuthUserProvider>
  );
}

export default function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<WorkspaceShellSkeleton />}>
      <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
    </Suspense>
  );
}
