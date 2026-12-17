// sun · two small helpers for the copy of the inner pages (pages.tsx, LandingCost.tsx)

/** a "light|heavy" heading as one plain sentence */
export const plain = (t: string) => t.replace('|', '')
/** A range and its unit stay on one line ("2 עד 3 דקות"): broken in the middle it reads as two numbers. */
export const tie = (t: string) => t.replace(/(\d+) עד (\d+)( (?=\S))?/g, (_, a, b, unit) => `${a}\u00A0עד\u00A0${b}${unit ? '\u00A0' : ''}`)
