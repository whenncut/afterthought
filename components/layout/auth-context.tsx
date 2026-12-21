"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { UserProfile } from "@/lib/types/api";

const AuthUserContext = createContext<UserProfile | null>(null);

export function AuthUserProvider({
  user,
  children,
}: {
  user: UserProfile;
  children: ReactNode;
}) {
  return <AuthUserContext value={user}>{children}</AuthUserContext>;
}

export function useAuthUser(): UserProfile {
  const user = useContext(AuthUserContext);
  if (!user) {
    throw new Error("useAuthUser must be used within an AuthUserProvider");
  }
  return user;
}
