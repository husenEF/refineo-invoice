import { requireOwner } from "@libs/auth/guard";
import AddInvoice from "./add-invoice";

export default async function AddInvoicePage() {
  await requireOwner();
  return <AddInvoice />;
}
