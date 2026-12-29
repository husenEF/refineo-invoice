import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { NO_STORE, refuse, refuseCrossSite, refuseUnlessOwner } from "@libs/auth/guard";
import { invoiceSchema } from "@libs/schemas/invoice-schema";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  const refused = refuseUnlessOwner(req);
  if (refused) return refused;

  const invoices = await prisma.invoice.findMany();
  return NextResponse.json(invoices, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const refused = refuseUnlessOwner(req) ?? refuseCrossSite(req);
  if (refused) return refused;

  const parsed = invoiceSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return refuse(400, parsed.error.issues.map((issue) => issue.message).join(". "));
  }

  // Named one by one: the id and the dates are the database's to set, not the sender's.
  const { name, number, dueDate, amount, status } = parsed.data;
  const newInvoice = await prisma.invoice.create({
    data: {
      name,
      number,
      dueDate: new Date(`${dueDate}T00:00:00.000Z`),
      amount: Number(amount),
      status,
    },
  });
  return NextResponse.json(newInvoice, { status: 201, headers: NO_STORE });
}
