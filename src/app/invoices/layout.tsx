import React from "react";
import BaseLayout from "@components/layouts/base";
import { requireOwner } from "@libs/auth/guard";

export default async function Layout({ children }: React.PropsWithChildren) {
  await requireOwner();
  return <BaseLayout>{children}</BaseLayout>;
}
