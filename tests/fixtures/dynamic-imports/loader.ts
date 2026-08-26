export async function loadFeature() {
  const { LazyFeature } = await import('./lazy-module');
  return new LazyFeature();
}
