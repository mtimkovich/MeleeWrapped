import { getWinningTeam, getDoublesData } from './doubles';
import { DoublesResult }                  from './types';

test('the team with stocks left wins a finished game', () => {
  expect(getWinningTeam({ 0: 0, 1: 4 }, null)).toBe(1);
});

test('a late quit-out is a loss for the quitter, even when ahead', () => {
  expect(getWinningTeam({ 0: 1, 1: 3 }, 0)).toBe(1);
  expect(getWinningTeam({ 0: 1, 1: 3 }, 1)).toBe(0);
});

test('a tied late quit-out goes to the team that stayed', () => {
  expect(getWinningTeam({ 0: 1, 1: 1 }, 1)).toBe(0);
});

test('an early quit-out does not count', () => {
  expect(getWinningTeam({ 0: 6, 1: 7 }, 0)).toBeNull();
});

test('adds up games, winrate and teammates', () => {
  const game = (mate: string, winner: number): DoublesResult => ({
    metadata: { lastFrame: 100 } as DoublesResult['metadata'],
    doubles: {
      winner,
      players: [
        { code: 'ME#1',  netplay: 'me',  team: 0, char: 'Fox' },
        { code: mate,    netplay: mate,  team: 0, char: 'Marth' },
        { code: 'OP#1',  netplay: 'op1', team: 1, char: 'Falco' },
        { code: 'OP#2',  netplay: 'op2', team: 1, char: 'Peach' },
      ],
    },
  });
  const data = getDoublesData([ game('A#1', 0), game('A#1', 1), game('B#1', 0) ], [ 'ME#1' ])!;
  expect(data.games).toBe(3);
  expect(data.playtime).toBe(300);
  expect(data.winrate).toBeCloseTo(2/3);
  expect(data.teammates.map(t => [ t.name, t.games, t.wins ])).toEqual([ ['A#1', 2, 1], ['B#1', 1, 1] ]);
});
