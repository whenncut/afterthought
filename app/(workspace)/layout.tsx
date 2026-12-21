import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { AuthUserProvider } from "@/components/layout/auth-context";
import { Skeleton } from "@/components/ui/skeleton";
import { getOptionalServerUser } from "@/lib/auth/session";

function WorkspaceShellSkeleton() {
  return (
    <div className="flex min-h-screen bg-canvas">
      <div className="hidden h-screen w-[232px] shrink-0 border-r border-border bg-surface p-4 md:block">
        <Skeleton className="h-7 w-28" />
        <div className="mt-8 space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
        <div className="mt-8 space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
      <div className="flex-1 p-6 md:p-10">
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
    redirect("/login");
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
