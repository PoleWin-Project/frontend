import AsyncStorage from '@react-native-async-storage/async-storage';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/native';

import { fetchGlobalLeaderboard, fetchLeagueLeaderboard } from '@/lib/api/leaderboard';
import { API_URL } from '@/lib/config';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  server.resetHandlers();
  jest.restoreAllMocks();
});
afterAll(() => server.close());

const players = [
  { username: 'Pilote1', points: 30 },
  { username: 'Pilote2', points: 20 },
];

function globalAnswers(body: unknown, status = 200) {
  server.use(http.get(`${API_URL}/leaderboard`, () => HttpResponse.json(body as Record<string, unknown>, { status })));
}

describe('fetchGlobalLeaderboard', () => {
  it.each([
    ['une liste directe', players],
    ['un champ items', { items: players }],
    ['un champ leaderboard', { leaderboard: players }],
    ['un champ data', { data: players }],
  ])('lit le classement quand le back renvoie %s', async (_label, body) => {
    globalAnswers(body);

    const result = await fetchGlobalLeaderboard();

    expect(result.map((p) => p.username)).toEqual(['Pilote1', 'Pilote2']);
  });

  it('numérote les joueurs si le back ne donne pas le rang', async () => {
    globalAnswers(players);

    expect((await fetchGlobalLeaderboard()).map((p) => p.rank)).toEqual([1, 2]);
  });

  it('garde le rang donné par le back', async () => {
    globalAnswers([{ username: 'Pilote1', points: 30, rank: 7 }]);

    expect((await fetchGlobalLeaderboard())[0].rank).toBe(7);
  });

  it('envoie le jeton du joueur connecté', async () => {
    await AsyncStorage.setItem('@polewin/accessToken', 'jeton-test');
    let auth: string | null = null;
    server.use(
      http.get(`${API_URL}/leaderboard`, ({ request }) => {
        auth = request.headers.get('Authorization');
        return HttpResponse.json([]);
      }),
    );

    await fetchGlobalLeaderboard();

    expect(auth).toBe('Bearer jeton-test');
  });

  it('renvoie une liste vide si le back est en erreur', async () => {
    globalAnswers({ message: 'Erreur' }, 500);

    expect(await fetchGlobalLeaderboard()).toEqual([]);
  });
});

describe('fetchLeagueLeaderboard', () => {
  it('numérote les joueurs d’une écurie si le rang manque', async () => {
    server.use(http.get(`${API_URL}/leaderboard/leagues/42`, () => HttpResponse.json({ items: players })));

    expect((await fetchLeagueLeaderboard('42')).map((p) => p.rank)).toEqual([1, 2]);
  });
});
