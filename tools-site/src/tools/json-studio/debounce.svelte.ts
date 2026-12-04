// Live results without stutter: small inputs update at once, big ones (e.g. a 5 MB JSON file)
// after typing pauses. Call during component setup.
export function debounced(get: () => string, bigAt = 100_000, ms = 300): { readonly value: string } {
  let v = $state.raw(get());
  $effect(() => {
    const x = get();
    if (x.length < bigAt) { v = x; return; }
    const t = setTimeout(() => (v = x), ms);
    return () => clearTimeout(t);
  });
  return { get value() { return v; } };
}
