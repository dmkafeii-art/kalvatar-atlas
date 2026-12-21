// Pure route planner. Only traverses caller-supplied, validated local edges.
// No save mutation, invented connections, or model calls.
export function planLocalRoute(start, destination, neighbors) {
  if (typeof start !== 'string' || typeof destination !== 'string' || typeof neighbors !== 'function') throw new TypeError('Invalid route input');
  if (start === destination) return [];
  const queue = [start], previous = new Map([[start, null]]);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    for (const next of neighbors(current) ?? []) {
      if (typeof next !== 'string' || previous.has(next)) continue;
      previous.set(next, current);
      if (next === destination) {
        const route = [];
        for (let at = next; at !== start; at = previous.get(at)) route.push(at);
        return route.reverse();
      }
      queue.push(next);
    }
  }
  return null;
}
