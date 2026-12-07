import type {
  DataGridColumn,
  DataGridRowAction,
} from "@duskmoon-dev/components/data-grid";
import type { ReactNode } from "react";
import type { createRoot } from "react-dom/client";
import type { LiveViewHook } from "../hooks/index.js";

export declare function createDuskmoonDataGrid(options?: {
  renderers?: Record<
    string,
    NonNullable<DataGridColumn<Record<string, unknown>>["renderCell"]>
  >;
  actionIcons?: Record<string, DataGridRowAction["icon"]>;
  stateRenderers?: Record<
    string,
    (sendAction: (name: string) => void) => ReactNode
  >;
  mountRoot?: typeof createRoot;
}): LiveViewHook;
export declare const DuskmoonDataGrid: ReturnType<
  typeof createDuskmoonDataGrid
>;
