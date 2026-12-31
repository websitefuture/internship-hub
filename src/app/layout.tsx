import type { Metadata } from "next";
import { Bricolage_Grotesque, Caveat, Instrument_Sans } from "next/font/google";
import Providers from "@/components/Providers";
import ViewTracker from "@/components/ViewTracker";
import "./globals.css";

const sans = Instrument_Sans({ variable: "--font-body", subsets: ["latin"] });
const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"] });
const hand = Caveat({ variable: "--font-hand", weight: "700", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Internship Nest: internships you can actually get to",
  description:
    "Answer nine questions and get real internships near you, plus companies in your field with an email written for each one. Free, no account needed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${hand.variable}`}>
      <body>
        <Providers>{children}</Providers>
        <ViewTracker />
      </body>
    </html>
  );
}
