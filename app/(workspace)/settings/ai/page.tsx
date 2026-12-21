import type { Metadata } from "next";
import { AiSettingsView } from "@/components/settings/ai-settings-view";

export const metadata: Metadata = {
  title: "AI Settings",
};

export default function AiSettingsPage() {
  return <AiSettingsView />;
}
