import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { auditEvents, bloodRequests } from "../../../../db/schema";

const allowed = new Set(["Verified", "Matching", "Reserved", "In transit", "Delivered", "Closed"]);

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    const body = await request.json() as { status?: string };
    if (!Number.isInteger(numericId) || !body.status || !allowed.has(body.status)) return Response.json({ error: "Invalid update" }, { status: 400 });
    const db = getDb();
    const [updated] = await db.update(bloodRequests).set({ status: body.status }).where(eq(bloodRequests.id, numericId)).returning();
    if (!updated) return Response.json({ error: "Request not found" }, { status: 404 });
    await db.insert(auditEvents).values({ eventType: "REQUEST_STATE_CHANGED", aggregateId: `REQ-${numericId}`, detail: body.status, evidenceMode: "SYNTHETIC" });
    return Response.json({ request: updated });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update request" }, { status: 500 });
  }
}
