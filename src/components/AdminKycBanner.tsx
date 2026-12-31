"use client";

import Link from "next/link";
import { ClipboardCheck, Landmark } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";

/** Names listed in the payout banner before it says "and N more". */
const PAYOUT_NAMES_SHOWN = 5;

type Counts = { kycReview: number; kycOldestAt: string | null; payoutSetup?: string[] };
type Waiting = { count: number; days: number; payoutSetup: string[] };

function waitingFrom(response: Counts): Waiting {
  const days = response.kycOldestAt ? Math.max(0, Math.floor((Date.now() - new Date(response.kycOldestAt).getTime()) / 86_400_000)) : 0;
  return { count: response.kycReview, days, payoutSetup: Array.isArray(response.payoutSetup) ? response.payoutSetup : [] };
}

/**
 * On every page of the console while creators are waiting on an admin.
 *
 * KYC: a creator cannot be paid until their identity is reviewed, and the
 * sidebar badge alone once let three submissions sit for weeks. Amber when
 * fresh, red once the oldest has waited two days. Not shown on the KYC page.
 *
 * Payouts: identity and bank approved but no Razorpay account yet. The
 * creator's checklist looks finished while their page still cannot take a
 * tip, so this names them until someone connects them from Manage on the
 * Creators page. Names the first few and counts the rest.
 */
export function AdminKycBanner() {
  const pathname = usePathname();
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  useEffect(() => {
    let active = true;
    void apiRequest<Counts>("/v1/admin/nav-counts").then((response) => { if (active) setWaiting(waitingFrom(response)); }).catch(() => undefined);
    return () => { active = false; };
  }, [pathname]);

  if (!waiting) return null;
  const showKyc = waiting.count > 0 && !pathname.startsWith("/kyc");
  // Shown on the Creators page too, so the list is still there after
  // opening the first name.
  const showPayout = waiting.payoutSetup.length > 0;
  const named = waiting.payoutSetup.slice(0, PAYOUT_NAMES_SHOWN);
  const more = waiting.payoutSetup.length - named.length;
  if (!showKyc && !showPayout) return null;

  const { days } = waiting;
  const late = days >= 2;
  const waited = days === 0 ? "today" : days === 1 ? "1 day" : `${days} days`;
  const who = waiting.count === 1 ? "1 creator is" : `${waiting.count} creators are`;
  return (
    <>
      {showKyc && (
        <div className={`kyc-banner ${late ? "late" : ""}`} role="status">
          <ClipboardCheck size={18} aria-hidden="true" />
          <span>
            <strong>{who} waiting for KYC review</strong>
            {" · oldest "}{days === 0 ? "sent today" : `waiting ${waited}`}. They cannot receive tips until it is reviewed.
          </span>
          <Link className="button" href="/kyc">Review now</Link>
        </div>
      )}
      {showPayout && (
        <div className="kyc-banner" role="status">
          <Landmark size={18} aria-hidden="true" />
          <span>
            <strong>
              {named.map((username, index) => (
                <span key={username}>{index > 0 && ", "}<Link href={`/creators?q=${encodeURIComponent(username)}`}>@{username}</Link></span>
              ))}
              {more > 0 && ` and ${more} more`}
              {waiting.payoutSetup.length === 1 ? " has" : " have"} no Razorpay payout account yet
            </strong>
            {" · "}KYC and bank are approved, but they cannot receive tips until payouts are connected from Manage.
          </span>
          <Link className="button" href={`/creators?q=${encodeURIComponent(waiting.payoutSetup[0])}`}>Connect payouts</Link>
        </div>
      )}
    </>
  );
}
