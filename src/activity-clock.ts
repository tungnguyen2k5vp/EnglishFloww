// Count interaction time, with a bounded reading allowance after each gesture.
export function activeSeconds(from: number, to: number, lastInteraction: number, visible: boolean) {
  if (!visible || ![from,to,lastInteraction].every(Number.isFinite)) return 0;
  return Math.max(0, Math.min(15, Math.floor((Math.min(to,lastInteraction+60000)-from)/1000)));
}
