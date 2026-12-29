import { getOwnCode } from './codes';
import { Result }     from './types';

const game = (codes: string[], doubles = false) => ({
  metadata: { players: codes.map(code => ({ names: { code } })) },
  doubles: doubles ? {} : undefined,
}) as unknown as Result;

test('singles pick you out from a regular doubles group', () => {
  const group = game(['ME#1', 'PAL#1', 'OP#1', 'OP#2'], true);
  expect(getOwnCode([ group, group, game(['ME#1', 'X#1']), game(['ME#1', 'Y#1']) ])).toBe('ME#1');
});

test('one singles opponent is told apart by the doubles games', () => {
  expect(getOwnCode([
    game(['ME#1', 'X#1']),
    game(['ME#1', 'A#1', 'B#1', 'C#1'], true),
  ])).toBe('ME#1');
});

test('asks when nothing separates the players', () => {
  const group = game(['ME#1', 'PAL#1', 'OP#1', 'OP#2'], true);
  expect(getOwnCode([ group, group ])).toBeNull();
});
