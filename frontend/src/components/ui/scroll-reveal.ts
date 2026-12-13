export const revealItemClassName =
  "h-full transition-[opacity,translate] ease-out data-[revealed=false]:translate-y-(--reveal-y) data-[revealed=false]:opacity-0 motion-reduce:!translate-y-0 motion-reduce:!opacity-100 motion-reduce:!transition-none";

export function revealItemStyle(index: number, staggerMs = 120, durationMs = 600) {
  return {
    transitionDuration: `${durationMs}ms`,
    transitionDelay: `${index * staggerMs}ms`,
  } as const;
}
