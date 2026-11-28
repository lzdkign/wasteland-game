// Kindergarten helpers: 2–3 big choices, short idle hints, praise rotation.
export const HINT_T = 7;
export const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function threeAround(answer, min = 1, max = 10) {
  const pref = [answer - 1, answer + 1, answer - 2, answer + 2].filter(n => n >= min && n <= max);
  const rest = [];
  for (let n = min; n <= max; n++) if (n !== answer && !pref.includes(n)) rest.push(n);
  shuffle(pref); shuffle(rest);
  return shuffle([answer, ...pref, ...rest].slice(0, 3));
}
export function threeLetters(want, pool = 'ABCDMSTOPG') {
  const rest = [...pool].filter(ch => ch !== want);
  shuffle(rest);
  return shuffle([want, rest[0], rest[1]]);
}
export const praise = n => ['praise_yes', 'praise_super', 'praise_wow'][(n || 0) % 3];
