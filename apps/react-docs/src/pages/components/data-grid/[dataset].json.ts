import type { APIRoute } from "astro";
import { ledger, orders } from "../../../../../shared/data-grid/orders";

const datasets = { orders, ledger };

export function getStaticPaths() {
  return Object.entries(datasets).map(([dataset, rows]) => ({
    params: { dataset },
    props: { rows },
  }));
}

export const GET: APIRoute = ({ props }) => Response.json(props.rows);
