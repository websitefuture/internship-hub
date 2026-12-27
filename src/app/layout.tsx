import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import Providers from "@/components/Providers";
import ViewTracker from "@/components/ViewTracker";
import "./globals.css";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  style: ["normal", "italic"],
});


export const metadata: Metadata = {
  title: "Internship Nest: internships you can actually get to",
  description:
    "Answer nine questions and get real internships near you, plus companies in your field with an email written for each one. Free, no account needed.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrumentSans.variable}`}>
      <body>
        <Providers>{children}</Providers>
        <ViewTracker />
      </body>
    </html>
  );
}
