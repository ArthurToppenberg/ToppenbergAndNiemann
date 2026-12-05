import { getAuth } from "../../../../lib/auth.ts";
import { ready } from "../../../../lib/setup.ts";

async function handle(request: Request) {
  await ready();
  return getAuth().handler(request);
}

export { handle as GET, handle as POST };
