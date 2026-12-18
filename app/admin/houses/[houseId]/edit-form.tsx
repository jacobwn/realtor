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
  };
};

export function EditForm({ houseId, defaults }: Props) {
  const [state, action, pending] = useActionState(
    updateHouse.bind(null, houseId),
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <label>
        Address
        <input
          type="text" 
          name="address"
          defaultValue={defaults.address}
          maxLength={500}
          required
        />
      </label>

      <label>
        Realtor&apos;s comment
        <textarea
          name="realtorsComment"
          defaultValue={defaults.realtorsComment}
          maxLength={5000}
        />
      </label>

      <label>
        Description
        <textarea
          name="description"
          defaultValue={defaults.description}
          maxLength={10000}
        />
      </label>

      <div className="flex flex-wrap gap-4">
        <label>
          <input
            type="checkbox"
            name="descriptionAdded"
            defaultChecked={defaults.descriptionAdded}
          />{" "}
          Description added
        </label>

        <label>
          <input
            type="checkbox"
            name="imagesAdded"
            defaultChecked={defaults.imagesAdded}
          />{" "}
          Images added
        </label>

        <label>
          <input type="checkbox" name="sold" defaultChecked={defaults.sold} />{" "}
          Sold
        </label>
      </div>

      <div>
        <button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {!pending && state?.ok && " Saved ✓"}
        {!pending && state && !state.ok && ` ${state.error}`}
      </div>
    </form>
  );
}