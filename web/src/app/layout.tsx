import type { Metadata } from "next";
import "@fontsource-variable/nunito";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Control documental",
  description: "Documentos de cumplimiento de subcontratistas",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}