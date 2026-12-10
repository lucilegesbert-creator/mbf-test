export function parseCents(input: string): number | null {
  const s = input.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100);
}

export const ENROLLMENT_STATUS: Record<string, string> = {
  pre_inscrit: "Pré-inscrit",
  confirme: "Confirmé",
  annule: "Annulé",
};
