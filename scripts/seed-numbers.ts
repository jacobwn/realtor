// scripts/seed-numbers.ts
import { recordIncomingNumber } from "@/lib/phone-numbers";

const numbers = ["+31612345678", "+31687654321", "+31611112222", "+31611112299"];

async function main() {
  for (const n of numbers) {
    const { number, isNew } = await recordIncomingNumber(n);
    console.log(isNew ? "added " : "exists", number);
  }
  process.exit(0); // the DB connection would otherwise keep the process alive
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});


// npx tsx --env-file=.env.local scripts/seed-numbers.ts