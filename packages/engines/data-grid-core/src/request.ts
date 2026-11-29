import { queryKey } from "./protocol.js"
import type { DataResult, QueryState, RequestToken } from "./types.js"

export function createRequestGate(instanceId: string) {
  if (!instanceId) throw new TypeError("A mounted grid requires an instance ID")
  let requestId = 0
  let active: RequestToken | undefined
  let revision = -1
  let destroyed = false

  return {
    begin(query: QueryState): RequestToken {
      if (destroyed) throw new Error("DataGrid request gate has been destroyed")
      revision = -1
      active = Object.freeze({ instanceId, queryKey: queryKey(query), requestId: ++requestId })
      return active
    },
    accept(result: Pick<DataResult<unknown>, "request" | "revision">): boolean {
      const token = result.request
      if (!active || token.instanceId !== active.instanceId || token.queryKey !== active.queryKey ||
        token.requestId !== active.requestId || !Number.isSafeInteger(result.revision) ||
        result.revision <= revision) return false
      revision = result.revision
      return true
    },
    clear(): void {
      active = undefined
    },
    destroy(): void {
      destroyed = true
      active = undefined
    },
  }
}

export function matchesGridResult(
  result: Pick<DataResult<unknown>, "request" | "revision">,
  request: RequestToken,
  query: QueryState,
  afterRevision = -1,
): boolean {
  return request.queryKey === queryKey(query) &&
    result.request.instanceId === request.instanceId &&
    result.request.queryKey === request.queryKey &&
    result.request.requestId === request.requestId &&
    Number.isSafeInteger(result.revision) && result.revision > afterRevision
}
