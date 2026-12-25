/** How the real sheet treats dates and typed text. Used by fake-google.js. */

function formatDay(date, zone) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/** The first moment of that day in that time zone. Like Google, 31 February rolls over instead of failing. */
function parseDay(text, zone) {
  const [y, m, d] = text.split('-').map(Number), noon = Date.UTC(y, m - 1, d, 12), day = formatDay(new Date(Date.UTC(y, m - 1, d)), 'UTC');
  let t = noon - 30 * 36e5;
  while (formatDay(new Date(t), zone) !== day) t += 9e5;
  return new Date(t);
}

/** setValues reads text as if a person typed it: formulas, numbers, dates. A leading ' keeps it as text. */
function typed(v) {
  if (typeof v !== 'string') return v;
  if (v[0] === "'") return v.slice(1);
  if (v[0] === '=' || v[0] === '+') return '#FORMULA!';
  if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true';
  if (/^-?[\d.,]+%?$/.test(v)) return parseFloat(v.replace(/,/g, ''));
  const date = v.match(/^(\d{1,4})[/-](\d{1,2})(?:[/-](\d{1,4}))?$/);
  return date ? new Date(2001, Number(date[2]) - 1, Number(date[1])) : v;
}

module.exports = { formatDay, parseDay, typed };
