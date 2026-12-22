import { invoke as call } from '@forge/bridge';

export { view, router, rovo } from '@forge/bridge';

/** Forge puts its own words in front of our error messages. Show only ours. */
export async function invoke(name, payload) {
  try {
    return await call(name, payload);
  } catch (e) {
    throw new Error(String(e?.message || e).replace(/^There was an error invoking the function - /, ''));
  }
}
