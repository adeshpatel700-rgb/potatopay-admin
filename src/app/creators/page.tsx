import { Suspense } from "react";
import AdminCreatorDirectory from "@/components/AdminCreatorDirectory";
// AdminCreatorDirectory reads ?q= from the URL, which needs a Suspense boundary to prerender.
export default function Page() { return <Suspense fallback={<div className="loading">Loading creators…</div>}><AdminCreatorDirectory /></Suspense>; }
