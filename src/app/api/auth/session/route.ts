import { NextRequest, NextResponse } from "next/server";
import { NO_STORE, refuseUnlessOwner } from "@libs/auth/guard";

/** Whether the owner is signed in: 200, or 401. */
export async function GET(req: NextRequest) {
  return refuseUnlessOwner(req) ?? NextResponse.json({ signedIn: true }, { headers: NO_STORE });
}
