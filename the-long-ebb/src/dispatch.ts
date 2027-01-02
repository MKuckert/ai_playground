import type { Entity, Handlers, OfType } from './types.ts';

export function dispatch<E extends Entity, Args extends unknown[]>(
  handlers: Partial<Handlers<E, Args>>,
  e: E,
  ...args: Args
) {
  const handle = handlers[e.type as E['type']] as
    | ((e: OfType<E, E['type']>, ...args: Args) => void)
    | undefined;
  handle?.(e as OfType<E, E['type']>, ...args);
}
