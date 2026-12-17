import { requireAdmin } from "@/lib/require-admin";
import { CreateBuyerForm } from "./create-buyer-form";

export const instant = false;

export default async function NewBuyerPage() {
  await requireAdmin();

  return (
    <div className="mx-auto mt-24 flex max-w-xs flex-col gap-3">
      <h1 className="text-lg font-semibold">New buyer</h1>
      <CreateBuyerForm />
    </div>
  );
}