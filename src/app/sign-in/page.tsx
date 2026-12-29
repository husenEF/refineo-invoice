import { redirect } from "next/navigation";
import { authConfig } from "@libs/auth/config";
import { isOwnerSignedIn } from "@libs/auth/guard";
import SignInForm from "./sign-in-form";

/** The settings are read for every request, not once when the app is built. */
export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await isOwnerSignedIn()) redirect("/invoices/list");
  return <SignInForm ready={authConfig() !== null} />;
}
