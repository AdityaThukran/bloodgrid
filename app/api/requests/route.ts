import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { auditEvents, bloodRequests } from "../../../db/schema";

const allowedComponents = new Set(["Red cells", "Platelets", "Fresh frozen plasma", "Cryoprecipitate", "Whole blood"]);
const allowedGroups = new Set(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);
const allowedUrgencies = new Set(["Immediate", "Within 4 hours", "Within 12 hours", "Scheduled"]);

export async function GET() {
  try {
    const rows = await getDb().select().from(bloodRequests).orderBy(desc(bloodRequests.createdAt), desc(bloodRequests.id)).limit(100);
    return Response.json({ requests: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load requests" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, string>;
    const normalizedGroup = body.bloodGroup?.replaceAll("−", "-");
    if (!body.hospital?.trim() || !allowedComponents.has(body.component) || !allowedGroups.has(normalizedGroup) || !allowedUrgencies.has(body.urgency) || !/^[A-Za-z0-9_-]{6,32}$/.test(body.verificationRef ?? "")) return Response.json({ error: "Invalid controlled field" }, { status: 400 });
    const units = Number(body.units);
    if (!Number.isInteger(units) || units < 1 || units > 20) return Response.json({ error: "Units must be between 1 and 20" }, { status: 400 });
    const matches: Record<string,string> = { "Red cells": "Ranchi Regional Blood Centre", Platelets: "Ranchi Medical College Blood Centre", "Fresh frozen plasma": "Dhanbad District Blood Centre", Cryoprecipitate: "Jamshedpur Blood Centre", "Whole blood": "Hazaribagh District Blood Centre" };
    const eta: Record<string,number> = { Immediate: 28, "Within 4 hours": 75, "Within 12 hours": 140, Scheduled: 180 };
    const db = getDb();
    const [created] = await db.insert(bloodRequests).values({ hospital: body.hospital.trim(), component: body.component, bloodGroup: normalizedGroup, units, urgency: body.urgency, verificationRef: body.verificationRef, centre: matches[body.component] ?? "Regional matching engine", etaMinutes: eta[body.urgency] ?? 45 }).returning();
    await db.insert(auditEvents).values({ eventType: "REQUEST_VERIFIED", aggregateId: `REQ-${created.id}`, detail: `${body.component}:${normalizedGroup}:${units}`, evidenceMode: "SYNTHETIC" });
    return Response.json({ request: created }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to create request" }, { status: 500 });
  }
}
