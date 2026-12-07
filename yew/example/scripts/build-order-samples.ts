import { join } from "node:path";
import { ledger, orders } from "../../../apps/shared/data-grid/orders";

const destination = process.env.TRUNK_STAGING_DIR;
if (!destination) throw new Error("Run this script through Trunk.");
for (const [name, rows] of Object.entries({ orders, ledger })) {
  await Bun.write(join(destination, "data-grid", name + ".json"), JSON.stringify(rows));
}
