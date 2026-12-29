import { requireOwner } from "@libs/auth/guard";
import InvoiceList from "./invoice-list";

export default async function InvoiceListPage() {
  await requireOwner();
  return <InvoiceList />;
}
