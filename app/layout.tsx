import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "After Thought — Keep good ideas moving",
  description:
    "Turn whiteboard ideas into knowledge you can find, revisit, and build on.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
