/** Mouse de verdade (não toque). */
export const temMouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
export const reduzirMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
