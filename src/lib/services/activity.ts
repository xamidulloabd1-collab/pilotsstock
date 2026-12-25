import { db, uid } from "@/lib/db";
export async function logActivity(entity: string, entityId: string, action: string, message: string) {
  await db.activity.add({ id: uid("act"), entity, entityId, action, message, at: Date.now() });
}
