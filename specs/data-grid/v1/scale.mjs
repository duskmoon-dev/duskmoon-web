/** A deterministic dataset with filterable and sortable values of each v1 type. */
export const columns = [
  ["name", "Name", "text"], ["city", "City", "text"],
  ["units", "Units", "number"], ["cost", "Cost", "number"],
  ["status", "Status", "enum"], ["region", "Region", "enum"],
  ["created", "Created", "date"], ["updated", "Updated", "timestamp"],
  ["enabled", "Enabled", "boolean"], ["verified", "Verified", "boolean"],
  ["description", "Description", "text"], ["rank", "Rank", "number"],
].map(([id, label, valueType]) => ({
  id, field: id, label, valueType, filter: {}, sort: {},
  searchable: id === "name" || id === "city",
}))

const cities = ["上海", "Tokyo", "São Paulo", "كلن", "Amsterdam", "Paris", "New York"]
const statuses = ["active", "pending", "archived"]

export function makeRows(count, seed = 0x5eed) {
  let state = seed | 0
  function next() {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return state >>> 0
  }
  return Array.from({ length: count }, (_, index) => {
    const id = index + 1
    const updated = new Date(Date.UTC(2025, 0, 1, 0, 0, next() % 31536000)).toISOString()
    return {
      id: `row-${id}`,
      name: `Record ${id}`,
      city: cities[next() % cities.length],
      units: next() % 10000,
      cost: (next() % 1000000) / 100,
      status: statuses[next() % statuses.length],
      region: index % 10 === 0 ? null : `R${next() % 8}`,
      created: updated.slice(0, 10),
      updated,
      enabled: index % 2 === 0,
      verified: index % 3 === 0,
      description: index % 10 === 0 ? "" : `Description ${id}`,
      rank: next() % 100,
    }
  })
}
