"use client";

import { useActionState } from "react";
import { updateHouse } from "./actions";

type Props = {
  houseId: number;
  defaults: {
    address: string;
    realtorsComment: string;
    description: string;
    descriptionAdded: boolean;
    imagesAdded: boolean;
    sold: boolean;
    commissionPercent: string;
    price: string;
    postToFacebook: boolean;
  };
};

const label = "flex flex-col gap-1 text-sm";
const field = "border p-2 text-base";
const check = "flex items-center gap-2 text-sm";

export function EditForm({ houseId, defaults }: Props) {
  const [state, action, pending] = useActionState(
    updateHouse.bind(null, houseId),
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className={label}>
        Address
        <input
          type="text"
          name="address"
          defaultValue={defaults.address}
          maxLength={500}
          required
          className={field}
        />
      </label>

      <label className={label}>
        Price
        <input
          type="number"
          name="price"
          defaultValue={defaults.price}
          min={0}
          step={1}
          className={field}
        />
      </label>

      <label className={label}>
        Commission (%)
        <input
          type="number"
          name="commissionPercent"
          defaultValue={defaults.commissionPercent}
          min={0}
          max={100}
          step="0.01"
          className={field}
        />
      </label>

      <label className={label}>
        Realtor&apos;s comment
        <textarea
          name="realtorsComment"
          defaultValue={defaults.realtorsComment}
          maxLength={5000}
          rows={3}
          className={field}
        />
      </label>

      <label className={label}>
        Description
        <textarea
          name="description"
          defaultValue={defaults.description}
          maxLength={10000}
          rows={5}
          className={field}
        />
      </label>

      <div className="flex flex-wrap gap-4">
        <label className={check}>
          <input
            type="checkbox"
            name="descriptionAdded"
            defaultChecked={defaults.descriptionAdded}
          />
          Description added
        </label>
        <label className={check}>
          <input
            type="checkbox"
            name="imagesAdded"
            defaultChecked={defaults.imagesAdded}
          />
          Images added
        </label>
        <label className={check}>
          <input type="checkbox" name="sold" defaultChecked={defaults.sold} />
          Sold
        </label>
        <label className={check}>
          <input
            type="checkbox"
            name="postToFacebook"
            defaultChecked={defaults.postToFacebook}
          />
          Post to Facebook
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {!pending && state?.ok && (
          <span className="text-sm text-green-600">Saved ✓</span>
        )}
        {!pending && state && !state.ok && (
          <span className="text-sm text-red-600">{state.error}</span>
        )}
      </div>
    </form>
  );
}