import { parseTourStep, tourStep } from '@/lib/onboarding';

describe('tourStep et parseTourStep', () => {
  it('relit exactement une étape encodée', () => {
    const text = tourStep(1, 11, 'Bienvenue', 'Suis le guide.');
    expect(parseTourStep(text)).toEqual({ step: 1, total: 11, title: 'Bienvenue', body: 'Suis le guide.' });
  });

  it('affiche un texte brut tel quel', () => {
    expect(parseTourStep('Un simple texte')).toEqual({ body: 'Un simple texte' });
  });

  it('renvoie un texte vide si rien n’est fourni', () => {
    expect(parseTourStep(undefined)).toEqual({ body: '' });
    expect(parseTourStep('')).toEqual({ body: '' });
  });

  it('traite un JSON sans texte d’étape comme du texte brut', () => {
    expect(parseTourStep('{"autre":1}')).toEqual({ body: '{"autre":1}' });
  });
});
