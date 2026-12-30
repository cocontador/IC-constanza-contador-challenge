import { Suspense } from "react";

import { DocumentList } from "@/components/document-list";
import { Header } from "@/components/header";
import { SummaryCards } from "@/components/summary-cards";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <h1 className="sr-only">Inicio</h1>
        {/* Next exige Suspense en los componentes que leen la URL. */}
        <Suspense>
          <SummaryCards />
          <DocumentList />
        </Suspense>
      </main>
    </>
  );
}