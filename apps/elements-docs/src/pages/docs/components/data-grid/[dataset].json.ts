import type { APIRoute } from 'astro';
import { ledger, orders } from '../../../../../../shared/data-grid/orders';

export function getStaticPaths() {
  return Object.entries({ ledger, orders }).map(([dataset, rows]) => ({
    params: { dataset },
    props: { rows },
  }));
}

export const GET: APIRoute = ({ props }) => Response.json(props.rows);
