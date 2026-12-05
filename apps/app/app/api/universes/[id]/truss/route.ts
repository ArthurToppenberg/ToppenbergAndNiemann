// Saving a universe's truss. A fixed address rather than a server action: those change with every
// deploy, and a tab that has been open since before one must still be able to save.
import { saveTruss } from "@app/db";
import { isCode, isId } from "../../../../../lib/input.ts";
import { currentUser } from "../../../../../lib/session.ts";

const answer = (status: number) => new Response(null, { status });

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await currentUser();
    if (!user) return answer(401);
    const id = Number((await params).id);
    const body: unknown = await request.json().catch(() => null);
    const code = (body as { code?: unknown } | null)?.code;
    if (!isId(id) || !isCode(code)) return answer(400);
    return answer((await saveTruss(id, code, user.id)) ? 204 : 404);
  } catch (error) {
    console.error("Saving a truss failed", error);
    return answer(500);
  }
}
