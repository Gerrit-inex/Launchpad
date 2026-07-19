import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { sentNotifications, subscribers } from "@/db/schema";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const sub = token
    ? db.select().from(subscribers).where(eq(subscribers.token, token)).get()
    : undefined;
  if (sub) {
    db.delete(sentNotifications).where(eq(sentNotifications.subscriberId, sub.id)).run();
    db.delete(subscribers).where(eq(subscribers.id, sub.id)).run();
  }
  return NextResponse.redirect(`${siteUrl()}/${sub?.locale ?? "de"}/alerts?sub=unsubscribed`);
}
