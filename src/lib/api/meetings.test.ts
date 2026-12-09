import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/native';

import { ApiError, placePronostic, rewardFor, rewardRange, type Prediction } from '@/lib/api/meetings';
import { API_URL } from '@/lib/config';

function prediction(type: string, options: [string, number][]): Prediction {
  return {
    id: 1,
    sessionId: 1,
    type,
    closesAt: '2026-01-01T00:00:00Z',
    rewardOptions: options.map(([value, rewardPoints]) => ({ value, rewardPoints, partialRewardPoints: null })),
  };
}

describe('rewardFor', () => {
  const winner = prediction('WINNER', [['VER', 10], ['HAM', 25], ['*', 50]]);

  it('donne les points prévus pour la réponse choisie', () => {
    expect(rewardFor(winner, 'HAM')).toBe(25);
  });

  it('ne tient pas compte des majuscules', () => {
    expect(rewardFor(winner, 'ham')).toBe(25);
  });

  it('se rabat sur l’option par défaut pour une réponse sans option dédiée', () => {
    expect(rewardFor(winner, 'LEC')).toBe(50);
  });

  it('utilise toujours l’option par défaut pour un podium', () => {
    const podium = prediction('PODIUM', [['VER', 10], ['*', 40]]);
    expect(rewardFor(podium, 'VER')).toBe(40);
  });

  it('renvoie null sans option de récompense', () => {
    expect(rewardFor(prediction('WINNER', []), 'VER')).toBeNull();
    expect(rewardFor(prediction('WINNER', [['VER', 10]]), 'HAM')).toBeNull();
  });
});

describe('rewardRange', () => {
  it('donne le minimum et le maximum de points possibles', () => {
    expect(rewardRange(prediction('WINNER', [['VER', 10], ['HAM', 25], ['*', 50]]))).toEqual({ min: 10, max: 50 });
  });

  it('renvoie null sans option de récompense', () => {
    expect(rewardRange(prediction('WINNER', []))).toBeNull();
  });
});

describe('placePronostic', () => {
  const url = `${API_URL}/predictions/12/pronostic`;
  const server = setupServer();

  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('envoie le choix du joueur et renvoie le prono enregistré', async () => {
    let body: unknown;
    server.use(
      http.post(url, async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ pronostic: { id: 1, predictionId: 12, status: 'pending' } });
      }),
    );

    const prono = await placePronostic(12, 'VER');

    expect(body).toEqual({ value: 'VER' });
    expect(prono).toEqual({ id: 1, predictionId: 12, status: 'pending' });
  });

  it('remonte le message du back quand le prono est refusé', async () => {
    server.use(
      http.post(url, () =>
        HttpResponse.json({ status: 'error', message: 'Pronostics fermés', code: 'PREDICTION_CLOSED' }, { status: 409 }),
      ),
    );

    await expect(placePronostic(12, 'VER')).rejects.toMatchObject({
      status: 409,
      message: 'Pronostics fermés',
      code: 'PREDICTION_CLOSED',
    });
  });

  it('donne un message générique si le back ne répond pas en JSON', async () => {
    server.use(http.post(url, () => new HttpResponse('Bad gateway', { status: 502 })));

    await expect(placePronostic(12, 'VER')).rejects.toBeInstanceOf(ApiError);
    await expect(placePronostic(12, 'VER')).rejects.toMatchObject({ status: 502, message: 'Erreur inattendue' });
  });
});
