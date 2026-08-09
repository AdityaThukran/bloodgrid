import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import "./shell-fixes.css";

export const metadata: Metadata = {
  title: "BloodGrid",
  description: "Local-first blood-network simulation and decision-support workspace.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
