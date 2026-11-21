import { Suspense } from "react";
import AdminTransactions from "@/components/AdminTransactions";
// AdminTransactions reads ?q= from the URL, which needs a Suspense boundary to prerender.
export default function Page() { return <Suspense fallback={<div className="loading">Loading transactions…</div>}><AdminTransactions /></Suspense>; }
