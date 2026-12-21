import type { Metadata } from "next";
import "./globals.css";
import { fontClassNames } from "@/app/fonts";
import { ToastProvider } from "@/components/ui/toast";
import { themeCssVars } from "@/config/theme.config";

export const metadata: Metadata = {
  title: {
    default: "Whiteboard",
    template: "%s — Whiteboard",
  },
  description:
    "A personal knowledge archive for physical whiteboards. Capture, transcribe, and search your ideas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontClassNames} style={themeCssVars}>
      <body className="bg-canvas text-ink font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
