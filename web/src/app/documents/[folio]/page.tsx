import { Suspense } from "react";

import { DocumentDetail } from "@/components/document-detail";
import { Header } from "@/components/header";

export default function DocumentPage() {
    return (
        <>
            <Header />
            <main className="mx-auto max-w-3xl px-4 py-6">
                <Suspense>
                    <DocumentDetail />
                </Suspense>
            </main>
        </>
    );
}