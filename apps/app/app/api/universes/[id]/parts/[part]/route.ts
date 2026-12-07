// Saving one part of a universe. A fixed address rather than a server action: those change with every
// deploy, and a tab that has been open since before one must still be able to save.
import { savePart } from "@app/db";
import { isId } from "../../../../../../lib/input.ts";
import { PARTS, isPart } from "../../../../../../lib/parts.ts";
import { currentUser } from "../../../../../../lib/session.ts";

const answer = (status: number) => new Response(null, { status });

export async function PUT(request: Request, { params }: { params: Promise<{ id: string; part: string }> }) {
  try {
    const user = await currentUser();
    if (!user) return answer(401);
    const { id: rawId, part } = await params;
    const id = Number(rawId);
    const body: unknown = await request.json().catch(() => null);
    if (!isId(id) || !isPart(part)) return answer(400);
    const data = PARTS[part].parse((body as { data?: unknown } | null)?.data);
    if (!data) return answer(400);
    return answer((await savePart(id, part, data, user.id)) ? 204 : 404);
  } catch (error) {
    console.error("Saving a universe's part failed", error);
    return answer(500);
  }
}
