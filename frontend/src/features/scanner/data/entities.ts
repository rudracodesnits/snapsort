export function entities(text: string) {
  const actions: { label: string; value: string; url?: string }[] = [];
  const patterns: [string, RegExp, string?][] = [
    ['Website', /https:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[a-z0-9_./?=&%-]*)?/gi, ''],
    ['UPI', /[\w.-]+@(?:ok\w+|ybl|paytm|upi|ibl|axl)\b/gi],
    ['Email', /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, 'mailto:'],
    ['Dial', /(?:\+\d{1,3}[ -]?)?\b[6-9]\d{9}\b/g, 'tel:'],
    ['Amount', /(?:INR|Rs\.?|[₹$£€])\s*\d[\d,.]*/gi],
    [
      'Reference',
      /\b(?:UTR|transaction id|ref|tracking id|coupon|promo code)[: #.-]+[a-z0-9-]{4,}/gi,
    ],
    ['Date', /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/g],
    ['Time', /\b\d{1,2}:\d{2}(?:\s?[ap]m)?\b/gi],
  ];
  for (const [label, re, prefix] of patterns) {
    for (const value of new Set(text.match(re) ?? [])) {
      actions.push({ label, value, url: prefix === undefined ? undefined : prefix + value });
      if (actions.length === 10) return actions;
    }
  }
  return actions;
}
