import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WatchTogether — Watch movies in sync",
  description:
    "Watch Netflix, Disney+, YouTube and more in perfect sync with friends. No login required.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
