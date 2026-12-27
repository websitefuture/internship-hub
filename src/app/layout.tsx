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
  title: "Internship Nest: find an internship before it's posted",
  description:
    "Finds businesses near you that could use a high schooler, reads their websites, and writes each one a project pitch. Free, no account needed.",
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
