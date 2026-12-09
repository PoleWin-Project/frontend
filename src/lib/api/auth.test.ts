import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/native';

import { login } from '@/lib/api/auth';
import { API_URL } from '@/lib/config';

const LOGIN_URL = `${API_URL}/auth/login`;

// Faux joueur : jamais de vraies données dans les tests.
const fakeUser = { id: 1, email: 'pilote@exemple.test', username: 'Pilote', roles: ['ROLE_USER'] };

// Faux serveur : chaque test choisit ce que le back répond.
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function backAnswers(status: number, body: Record<string, unknown>) {
  server.use(http.post(LOGIN_URL, () => HttpResponse.json(body, { status })));
}

describe('login', () => {
  it('envoie l’identifiant et le mot de passe au back', async () => {
    let received: unknown;
    server.use(
      http.post(LOGIN_URL, async ({ request }) => {
        received = await request.json();
        return HttpResponse.json({ accessToken: 'a', refreshToken: 'r', user: fakeUser });
      }),
    );

    await login('Pilote', 'MotDePasse1!');

    expect(received).toEqual({ identifier: 'Pilote', password: 'MotDePasse1!' });
  });

  it('renvoie les jetons et le joueur quand la connexion réussit', async () => {
    backAnswers(200, { accessToken: 'jeton-acces', refreshToken: 'jeton-refresh', user: fakeUser, _links: {} });

    expect(await login('Pilote', 'MotDePasse1!')).toEqual({
      ok: true,
      data: { accessToken: 'jeton-acces', refreshToken: 'jeton-refresh', user: fakeUser },
    });
  });

  it('explique un mauvais mot de passe', async () => {
    backAnswers(401, { status: 'error', message: 'Invalid credentials' });

    expect(await login('Pilote', 'faux')).toEqual({ ok: false, error: 'Email/pseudo ou mot de passe incorrect.' });
  });

  it('demande de patienter après trop de tentatives', async () => {
    backAnswers(429, { status: 'error', message: 'Too many requests' });

    expect(await login('Pilote', 'faux')).toEqual({
      ok: false,
      error: 'Trop de tentatives. Réessaie dans quelques minutes.',
    });
  });

  it('signale un serveur en panne', async () => {
    backAnswers(503, { status: 'error', message: 'Service unavailable' });

    expect(await login('Pilote', 'MotDePasse1!')).toEqual({
      ok: false,
      error: 'Serveur indisponible. Réessaie plus tard.',
    });
  });

  it('gère une erreur renvoyée avec un statut 200', async () => {
    backAnswers(200, { status: 'error', message: 'Invalid credentials' });

    expect(await login('Pilote', 'faux')).toEqual({ ok: false, error: 'Email/pseudo ou mot de passe incorrect.' });
  });

  it('signale une coupure réseau', async () => {
    server.use(http.post(LOGIN_URL, () => HttpResponse.error()));

    expect(await login('Pilote', 'MotDePasse1!')).toEqual({
      ok: false,
      error: "Erreur réseau. Vérifie le Wi-Fi et l'adresse de l'API.",
    });
  });

  it('ne plante pas si le back répond autre chose que du JSON', async () => {
    server.use(http.post(LOGIN_URL, () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })));

    expect(await login('Pilote', 'MotDePasse1!')).toEqual({
      ok: false,
      error: 'Une erreur inattendue est survenue pendant la connexion.',
    });
  });
});
