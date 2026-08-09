import { desc } from "drizzle-orm";
import { getDb } from "../../../db";
import { auditEvents } from "../../../db/schema";

export async function GET() {
  try {
    const events = await getDb().select().from(auditEvents).orderBy(desc(auditEvents.id)).limit(200);
    return Response.json({ events });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load audit events" }, { status: 500 });
  }
}
