import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../styles/global.css";

export const metadata: Metadata = {
  title: "pokemon",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // suppressHydrationWarning évite l'erreur d'hydratation causée par les
    // attributs injectés sur <html> par certaines extensions (ex: crxlauncher).
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
