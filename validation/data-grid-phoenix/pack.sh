#!/usr/bin/env bash
# Run after building icons, Core, data-grid-core, React Components and Phoenix assets.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
consumer=$(mktemp -d)
server_pid=
cleanup() {
  if [[ -n "$server_pid" ]]; then kill "$server_pid" 2>/dev/null || true; fi
  rm -rf "$consumer"
}
trap cleanup EXIT
case "${1:-}" in
  ""|--scale) ;;
  *) echo "Usage: $0 [--scale]" >&2; exit 2 ;;
esac
mkdir -p "$consumer"/{npm,hex-package,hex-icons}
for path in packages/engines/icons packages/css/core packages/engines/data-grid-core packages/react/components phoenix/apps/duskmoon_phoenix; do
  (cd "$repo/$path" && npm pack --silent --pack-destination "$consumer/npm")
done
(cd "$repo/phoenix/apps/duskmoon_phoenix" && MIX_ENV=prod mix hex.build --output "$consumer/grid.tar")
(cd "$repo/phoenix/apps/duskmoon_icons" && MIX_ENV=prod mix hex.build --output "$consumer/icons.tar")
cd "$consumer"
tar -xf grid.tar -C hex-package
tar -xzf hex-package/contents.tar.gz -C hex-package
tar -xf icons.tar -C hex-icons
tar -xzf hex-icons/contents.tar.gz -C hex-icons
node --input-type=module <<'JS'
import { execFileSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
const artifacts = readdirSync("npm").filter((name) => name.endsWith(".tgz")).map((name) => {
  const path = `npm/${name}`;
  const manifest = JSON.parse(execFileSync("tar", ["-xOf", path, "package/package.json"]));
  return [manifest.name, `file:${path}`];
});
writeFileSync("package.json", JSON.stringify({
  name: "isolated-phoenix-grid", private: true, type: "module",
  dependencies: { ...Object.fromEntries(artifacts), react: "19.3.1", "react-dom": "19.3.1" },
  devDependencies: { "@types/react": "19.2.18", "@types/react-dom": "19.2.4" },
}, null, 2));
JS
npm install --no-audit --no-fund --ignore-scripts --prefer-offline
cat > hook.ts <<'TS'
import { createDuskmoonDataGrid, DuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";
const hooks = {
  DuskmoonDataGrid,
  OrdersGrid: createDuskmoonDataGrid({ renderers: { amount: (value) => String(value) } }),
};
export { hooks };
TS
"$repo/node_modules/.bin/tsc" --strict --noEmit --module NodeNext --target ES2022 hook.ts
node --input-type=module -e 'import {DuskmoonDataGrid} from "duskmoon_phoenix/react-data-grid"; if (typeof DuskmoonDataGrid.mounted !== "function" || typeof DuskmoonDataGrid.renderColumnSettings !== "function") throw new Error("Missing packed grid or column settings hook")'
cat > entry.mjs <<'JS'
export { createDuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";
JS
bun build entry.mjs --target browser --minify --outdir public
cp "$repo/validation/phoenix-native/mix.exs" mix.exs
mix deps.get
mix compile
cat > render.exs <<'EX'
defmodule PackedGrid do
  use Phoenix.Component
  use DuskmoonPhoenix.Component

  def render(assigns) do
    ~H"""
    <.dm_data_grid id="packed" columns={[]} rows={[%{id: 21}]} mode="server" row_count={40}/>
    <.dm_grid_filters id="packed-filters" columns={[]} query={@query} event="filter" show_chips={false}/>
    <.dm_grid_filter_chips id="packed-chips" query={@query} event="filter"/>
    <.dm_grid_column_settings id="packed-columns" columns={@columns} event="columns"/>
    """
  end
end
rule = %{"columnId" => "paid", "operator" => "eq", "value" => false}
query = %{"keyword" => "中文", "filters" => [rule], "pageIndex" => 2}
columns = [%{id: "amount", field: "amount", label: "Amount", valueType: "number"}]
html = PackedGrid.render(%{query: query, columns: columns}) |> Phoenix.HTML.Safe.to_iodata() |> IO.iodata_to_binary()
unless String.contains?(html, ["DuskmoonDataGrid"]) && String.contains?(html, "packed-mount"),
  do: raise "Hex consumer did not render the packed HEEx grid"
chip_markers = ["id=\"packed-chips\"", "Remove search 中文", "Remove paid eq false", "name=\"keyword\" value=\"\""]
unless length(Regex.scan(~r/class="data-grid-chips"/, html)) == 1 &&
         Enum.all?(chip_markers, &String.contains?(html, &1)),
  do: raise "Hex consumer did not render the standalone native filter chips"
case DuskmoonPhoenix.Component.DataEntry.GridFilters.apply_input(query, %{"action" => "keyword", "keyword" => ""}, []) do
  {:ok, %{"keyword" => "", "filters" => [^rule], "pageIndex" => 0}} -> :ok
  _ -> raise "Hex consumer could not clear the keyword alone"
end
unless Enum.all?(["packed-columns-mount", "columnSettingsOnly"], &String.contains?(html, &1)),
  do: raise "Hex consumer did not render the standalone column settings mount"
IO.puts("Packed npm hook, browser bundle, and Hex HEEx grid and standalone controls consumer passed")
EX
mix run render.exs

if [[ "${1:-}" == --scale ]]; then
  cp "$repo/validation/data-grid-phoenix/scale-client.mjs" "$repo/validation/data-grid-phoenix/scale.exs" .
  bun build scale-client.mjs --target browser --production --minify --outfile public/app.js
  node --input-type=module <<'JS'
import { copyFileSync } from "node:fs";
copyFileSync(new URL(import.meta.resolve("duskmoon_phoenix/css")), "public/phoenix.css");
copyFileSync(new URL(import.meta.resolve("@duskmoon-dev/components/styles.css")), "public/react.css");
JS
  node "$repo/validation/data-grid-phoenix/scale.mjs" --fixtures "$consumer"
  port=${DATA_GRID_PHOENIX_SCALE_PORT:-4547}
  origin="http://127.0.0.1:$port"
  PORT="$port" mix run scale.exs > server.log 2>&1 &
  server_pid=$!
  ready=false
  for ((attempt = 0; attempt < 120; attempt++)); do
    if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
    if curl --fail --silent "$origin/ready" > /dev/null; then ready=true; break; fi
    sleep 0.25
  done
  if [[ "$ready" != true ]] || ! node "$repo/validation/data-grid-phoenix/scale.mjs" "$origin"; then
    tail -n 60 server.log | cut -c 1-800 >&2
    exit 1
  fi
fi
