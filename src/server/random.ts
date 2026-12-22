/** Every random choice in the mock goes through here, so tests can pin it. */
export let random = Math.random

export function setRandom(fn: () => number) {
  random = fn
}
