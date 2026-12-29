import { Result } from './types';

export const getAllCodes = (results: Array<Result>) => results.reduce((codes, { metadata }) => {
  Object.values(metadata.players).forEach(({ names }) => {
    codes[names.code] = (codes[names.code] || 0) + 1;
  });
  return codes;
}, {} as any);

// Returns the player's code if the replays leave no doubt, otherwise null.
// Singles decide when there are any, since you're the only constant there.
export const getOwnCode = (results: Array<Result>): string | null => {
  const singles = results.filter(r => !r.doubles);
  const games = singles.length ? singles : results;
  let candidates = Object.entries(getAllCodes(games))
    .filter(([, count]) => count === games.length)
    .map(([code]) => code);

  // All singles against one person: see which of you is in more games overall
  if (candidates.length > 1) {
    const totals = getAllCodes(results);
    const most = Math.max(...candidates.map(code => totals[code]));
    candidates = candidates.filter(code => totals[code] === most);
  }

  return candidates.length === 1 ? candidates[0] : null;
};

export const getName = (results: Array<Result>, codes: Array<string>) => {
  const all_names = results.reduce((names, { metadata }) => {
    const our_info = Object.values(metadata.players).find(p => codes.includes(p.names.code));
    const our_name = our_info?.names?.netplay || '';
    names[our_name] = (names[our_name] || 0) + 1;
    return names;
  }, {} as any);
  return Object.entries(all_names)
    .sort((a: any, b: any) => b[1] - a[1])[0][0];
};
