export function stableHistoryRows<T>(items: readonly T[]): (T & {rowKey:string})[] {
  // History has no durable task id. The canonical record and occurrence count
  // are unique across identical entries without relying on second-resolution time.
  const occurrences = new Map<string, number>()
  return items.map(row=>{
    const signature=JSON.stringify(row)
    const occurrence=occurrences.get(signature)??0
    occurrences.set(signature,occurrence+1)
    return {...row,rowKey:signature+'#'+occurrence}
  }).reverse()
}
