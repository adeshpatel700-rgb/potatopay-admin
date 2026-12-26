"use client";

import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";

type Counts = { kycReview: number; kycOldestAt: string | null };
type Waiting = { count: number; days: number };

function waitingFrom(response: Counts): Waiting {
  const days = response.kycOldestAt ? Math.max(0, Math.floor((Date.now() - new Date(response.kycOldestAt).getTime()) / 86_400_000)) : 0;
  return { count: response.kycReview, days };
}

/**
 * On every page of the console while identity checks are waiting.
 *
 * A creator cannot be paid until their KYC is reviewed, and the sidebar badge
 * alone once let three submissions sit for weeks. Amber when fresh, red once
 * the oldest has waited two days. Not shown on the KYC page itself.
 */
export function AdminKycBanner() {
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  useEffect(() => {
    let active = true;
    void apiRequest<Counts>("/v1/admin/nav-counts").then((response) => { if (active) setWaiting(waitingFrom(response)); }).catch(() => undefined);
    return () => { active = false; };
  }, [pathname]);

  if (!waiting || waiting.count <= 0 || pathname.startsWith("/kyc")) return null;
  const { days } = waiting;
  const late = days >= 2;
  const waited = days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`;
  const who = waiting.count === 1 ? "1 creator is" : `${waiting.count} creators are`;
  return (
    <div className={`kyc-banner ${late ? "late" : ""}`} role="status">
      <ClipboardCheck size={18} aria-hidden="true" />
      <span>
        <strong>{who} waiting for KYC review</strong>
        {" · oldest "}{days === 0 ? "sent today" : `waiting ${waited}`}. They cannot receive tips until it is reviewed.
      </span>
      <Link className="button" href="/kyc">Review now</Link>
    </div>
  );
}
