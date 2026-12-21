import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LandingView } from "@/components/landing/landing-view";
import { getOptionalServerUser } from "@/lib/auth/session";

async function RootContent() {
  const user = await getOptionalServerUser();
  if (user) {
    redirect("/board");
  }
  return <LandingView />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<LandingView />}>
      <RootContent />
    </Suspense>
  );
}
