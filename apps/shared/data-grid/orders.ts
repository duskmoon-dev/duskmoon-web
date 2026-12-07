export interface Order {
  id: number;
  customer: string;
  amount: number;
  paid: boolean;
  placed?: string;
  channel?: string;
  destination?: string;
  warehouse?: string;
  shipping?: string;
  items?: number;
  reference?: string;
}

const customers = [
  "Ava Martin",
  "Liam Wilson",
  "Sofia Rossi",
  "Noah Williams",
  "Maya Singh",
  "Leo García",
  "Mei Wong",
  "Amir Hassan",
  "Nora Hansen",
  "Luca Costa",
];

export const orders: Order[] = [
  ...customers.map((customer, i) => ({
    id: 1001 + i,
    customer,
    amount: 300 - i * 10,
    paid: i % 3 !== 0,
  })),
  { id: 1048, customer: "Kim Park", amount: 160, paid: true },
  { id: 1041, customer: "Maya Singh", amount: 150, paid: false },
  { id: 1042, customer: "Noah Williams", amount: 130, paid: true },
  { id: 1050, customer: "Sam Patel", amount: 112, paid: true },
  { id: 1043, customer: "Olivia Brown", amount: 100, paid: true },
  { id: 1047, customer: "Béla Nagy", amount: 94, paid: false },
  { id: 1044, customer: "Leo García", amount: 80, paid: true },
  { id: 1046, customer: "Ana Reyes", amount: 72, paid: true },
  { id: 1045, customer: "Mei Wong", amount: 50, paid: true },
  { id: 1049, customer: "Lin Chen", amount: 37, paid: false },
  ...Array.from({ length: 30 }, (_, i) => ({
    id: 1011 + i,
    customer: customers[i % customers.length],
    amount: 35 - i * 0.75,
    paid: i % 3 !== 0,
  })),
];

const ledgerCustomers = [
  "Kim Park",
  "Sam Patel",
  "Béla Nagy",
  "Ana Reyes",
  "Lin Chen",
  "Maya Singh",
  "Noah Williams",
  "Mei Wong",
];
const destinations = [
  ["Seattle, WA", "Tacoma"],
  ["Austin, TX", "Dallas"],
  ["Portland, OR", "Salem"],
  ["Boston, MA", "Worcester"],
  ["San Diego, CA", "Ontario"],
  ["Denver, CO", "Aurora"],
];

export const ledger: Order[] = Array.from({ length: 150 }, (_, i) => {
  const [destination, warehouse] = destinations[i % destinations.length];
  const items = 1 + (i % 8);
  return {
    id: 2001 + i,
    customer: ledgerCustomers[i % ledgerCustomers.length],
    placed: new Date(Date.UTC(2026, 0, 1 + Math.floor(i / 3)))
      .toISOString()
      .slice(0, 10),
    channel: ["Online store", "Wholesale", "Retail"][i % 3],
    destination,
    warehouse,
    shipping: ["Standard", "Express", "Pickup"][Math.floor(i / 3) % 3],
    items,
    reference: `PO-${String(50041 + i).padStart(6, "0")}`,
    amount: items * (12.5 + (i % 29)),
    paid: i % 4 !== 1,
  };
});
