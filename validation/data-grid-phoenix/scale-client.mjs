import { Socket } from "./deps/phoenix/priv/static/phoenix.mjs";
import { LiveSocket } from "./deps/phoenix_live_view/priv/static/phoenix_live_view.esm.js";
import { DuskmoonDataGrid } from "duskmoon_phoenix/react-data-grid";

const csrfToken = document.querySelector('meta[name="csrf-token"]').content;
const liveSocket = new LiveSocket("/live", Socket, {
  hooks: { DuskmoonDataGrid },
  params: { _csrf_token: csrfToken },
});
liveSocket.connect();
