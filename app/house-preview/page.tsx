import { Collapsible } from '@/components/collapsible';

type TestHouse = {
  id: number;
  address: string;
  price: number | null;
  commissionPercent: number | null;
  sold: boolean;
  description: string | null; // null = not done
  images: string[]; // empty = not done
};

// ---- test data ----
const me = { commissionShare: 40, recruitCommissionShare: 10 };

const myHouses: TestHouse[] = [
  {
    id: 1,
    address: '12 Maple Street',
    price: 450000,
    commissionPercent: 3,
    sold: false,
    description: 'Bright three-bedroom with a renovated kitchen and a small garden.',
    images: ['#', '#', '#'],
  },
  {
    id: 2,
    address: '8 Harbor Road',
    price: 720000,
    commissionPercent: 2.5,
    sold: true,
    description: 'Waterfront apartment, two bedrooms, private parking.',
    images: ['#', '#'],
  },
  {
    id: 3,
    address: '301 Oak Avenue',
    price: null,
    commissionPercent: null,
    sold: false,
    description: null,
    images: [],
  },
];

const recruits = [
  {
    id: 'u1',
    name: 'Dana Cohen',
    houses: [
      {
        id: 4,
        address: '55 Birch Lane',
        price: 380000,
        commissionPercent: 3,
        sold: false,
        description: 'Cozy two-bedroom close to the station.',
        images: [],
      },
      {
        id: 5,
        address: '9 Willow Court',
        price: 510000,
        commissionPercent: 3,
        sold: true,
        description: null,
        images: ['#'],
      },
    ] as TestHouse[],
  },
  { id: 'u2', name: 'Sam Levi', houses: [] as TestHouse[] },
];
// ---------------------

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function HouseCard({ h, share }: { h: TestHouse; share: number }) {
  const commission =
    h.price != null && h.commissionPercent != null
      ? (h.price * h.commissionPercent) / 100
      : null;
  const cut = commission != null ? (commission * share) / 100 : null;
  const pctOfPrice =
    h.commissionPercent != null ? (h.commissionPercent * share) / 100 : null;

  return (
    <Collapsible
      className="border"
      header={
        <span className="flex gap-3">
          <span>{h.address}</span>
          <span className={`text-sm ${h.sold ? 'text-green-600' : 'text-gray-500'}`}>
            {h.sold ? 'Sold' : 'Not sold'}
          </span>
        </span>
      }
    >
      <div className="flex flex-col gap-1 text-sm">
        <p>Price: {h.price != null ? money.format(h.price) : '—'}</p>
        <p>
          Commission:{' '}
          {commission != null
            ? `${money.format(commission)} (${num.format(h.commissionPercent!)}%)`
            : '—'}
        </p>
        <p>
          {h.sold ? 'Earned' : 'Your share if sold'}:{' '}
          {cut != null
            ? `${money.format(cut)} (${num.format(share)}% of commission, ${num.format(pctOfPrice!)}% of price)`
            : '—'}
        </p>
      </div>

      {h.description && (
        <Collapsible className="mt-2 border" header={<span className="text-sm">Description done</span>}>
          <p className="text-sm">{h.description}</p>
        </Collapsible>
      )}

      {h.images.length > 0 && (
        <Collapsible className="mt-2 border" header={<span className="text-sm">Images done</span>}>
          <ul className="flex flex-col gap-1 text-sm">
            {h.images.map((url, i) => (
              <li key={i}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
                  Image {i + 1}
                </a>
              </li>
            ))}
          </ul>
        </Collapsible>
      )}
    </Collapsible>
  );
}

function HouseStack({ houses, share }: { houses: TestHouse[]; share: number }) {
  if (houses.length === 0) return <p className="text-sm text-gray-500">No houses yet.</p>;
  return (
    <div className="flex flex-col gap-2">
      {houses.map((h) => (
        <HouseCard key={h.id} h={h} share={share} />
      ))}
    </div>
  );
}

export default function HousesPreviewPage() {
  return (
    <main className="mx-auto mt-12 flex max-w-xl flex-col gap-3 p-4">
      <h1 className="text-xl">My houses</h1>
      <HouseStack houses={myHouses} share={me.commissionShare} />

      {recruits.map((r) => (
        <Collapsible
          key={r.id}
          className="border"
          header={
            <span className="flex gap-3">
              <span>{r.name}</span>
              <span className="text-sm text-gray-500">{r.houses.length} houses</span>
            </span>
          }
        >
          <HouseStack houses={r.houses} share={me.recruitCommissionShare} />
        </Collapsible>
      ))}
    </main>
  );
}