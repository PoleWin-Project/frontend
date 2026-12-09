import { rewardFor, rewardRange, type Prediction } from '@/lib/api/meetings';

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
