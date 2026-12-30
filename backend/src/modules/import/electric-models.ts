/** Models sold only as electric cars, by brand. Ones that also exist as a hybrid are left out. */
const ELECTRIC_ONLY: Record<string, RegExp> = {
  audi: /^((rs|s|q[468]) )?e-tron/,
  bmw: /^i([457]|x\d?)\b/,
  byd: /^(atto 3|dolphin|seagull|sealion 7)\b/,
  hyundai: /^(inster|ioniq [569])\b/,
  kia: /^ev\d\b/,
  'mercedes-benz': /^eq[abcestv]\b/,
  mg: /^4\b/,
  nissan: /^(ariya|leaf)\b/,
  peugeot: /^e-\d{3,4}\b/,
  porsche: /^taycan\b/,
  renault: /^zoe\b/,
  tesla: /^/,
  toyota: /^bz4x\b/,
  volkswagen: /^id\b/,
};

export function isElectricOnly(brand: string, model: string): boolean {
  return ELECTRIC_ONLY[brand.toLowerCase()]?.test(model.toLowerCase()) ?? false;
}
