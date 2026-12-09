import { Exo } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const exo = Exo({
  variable: "--font-exo",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

export const metadata = {
  title: "REPL VAS - Vendor Addition System",
  description: "Rucha Engineers vendor addition and approval system",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${exo.variable} antialiased flex h-screen overflow-hidden`}
        suppressHydrationWarning={true}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
