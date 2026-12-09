import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Pronostic } from '@/lib/api/meetings';
import { computeNewResolved, getSeenResolvedIds, isResolved, markResolvedSeen } from '@/lib/pronoResults';

const SEEN_KEY = '@polewin/seenResolvedPronos';

function prono(id: number, status: string, scoringModel: Pronostic['scoringModel'] = 'fixed_reward'): Pronostic {
  return { id, predictionId: 1, status, scoringModel };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('isResolved', () => {
  it('considère gagné, perdu et annulé comme résolus', () => {
    expect(isResolved(prono(1, 'won'))).toBe(true);
    expect(isResolved(prono(2, 'lost'))).toBe(true);
    expect(isResolved(prono(3, 'void'))).toBe(true);
  });

  it('considère un prono en attente comme non résolu', () => {
    expect(isResolved(prono(1, 'pending'))).toBe(false);
  });
});

describe('getSeenResolvedIds', () => {
  it('renvoie une liste vide si rien n’a encore été vu', async () => {
    expect(await getSeenResolvedIds()).toEqual([]);
  });

  it('renvoie une liste vide si le stockage est abîmé', async () => {
    await AsyncStorage.setItem(SEEN_KEY, 'pas du JSON');
    expect(await getSeenResolvedIds()).toEqual([]);
  });

  it('ignore les valeurs qui ne sont pas des identifiants', async () => {
    await AsyncStorage.setItem(SEEN_KEY, JSON.stringify([1, 'deux', null, 3]));
    expect(await getSeenResolvedIds()).toEqual([1, 3]);
  });
});

describe('markResolvedSeen', () => {
  it('ajoute les nouveaux identifiants sans doublon', async () => {
    await markResolvedSeen([1, 2]);
    await markResolvedSeen([2, 3]);
    expect(await getSeenResolvedIds()).toEqual([1, 2, 3]);
  });
});

describe('computeNewResolved', () => {
  it('au premier lancement, n’annonce rien et retient l’historique', async () => {
    const result = await computeNewResolved([prono(1, 'won'), prono(2, 'lost'), prono(3, 'pending')]);

    expect(result).toEqual({ toAnnounce: [], isBaseline: true });
    expect(await getSeenResolvedIds()).toEqual([1, 2]);
  });

  it('ensuite, annonce seulement les pronos résolus depuis la dernière fois', async () => {
    await computeNewResolved([prono(1, 'won'), prono(2, 'pending')]);

    const result = await computeNewResolved([prono(1, 'won'), prono(2, 'lost'), prono(3, 'won')]);

    expect(result.isBaseline).toBe(false);
    expect(result.toAnnounce.map((p) => p.id)).toEqual([2, 3]);
  });

  it('n’annonce pas deux fois le même prono une fois marqué comme vu', async () => {
    await computeNewResolved([]);
    const first = await computeNewResolved([prono(1, 'won')]);
    await markResolvedSeen(first.toAnnounce.map((p) => p.id));

    const second = await computeNewResolved([prono(1, 'won')]);

    expect(second.toAnnounce).toEqual([]);
  });

  it('n’annonce jamais les pronos de la Saison Bêta', async () => {
    await computeNewResolved([]);

    const result = await computeNewResolved([prono(1, 'won', 'legacy_stake'), prono(2, 'won')]);

    expect(result.toAnnounce.map((p) => p.id)).toEqual([2]);
    expect(await getSeenResolvedIds()).toContain(1);
  });
});
