function loadConfig(hostUri?: string) {
  jest.resetModules();
  jest.doMock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { hostUri } } }));
  return jest.requireActual<typeof import('@/lib/config')>('@/lib/config');
}

const ORIGINAL_API_URL = process.env.EXPO_PUBLIC_API_URL;

beforeEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
});

afterAll(() => {
  if (ORIGINAL_API_URL === undefined) delete process.env.EXPO_PUBLIC_API_URL;
  else process.env.EXPO_PUBLIC_API_URL = ORIGINAL_API_URL;
});

describe('adresse du back', () => {
  it('prend en priorité l’adresse donnée dans la configuration', () => {
    process.env.EXPO_PUBLIC_API_URL = ' https://api.exemple.test/api/v1 ';
    expect(loadConfig('192.168.1.13:8081').API_URL).toBe('https://api.exemple.test/api/v1');
  });

  it('utilise l’adresse du Mac sur le réseau quand l’app tourne sur un téléphone', () => {
    expect(loadConfig('192.168.1.13:8081').API_URL).toBe('http://192.168.1.13:8000/api/v1');
  });

  it('utilise localhost sinon', () => {
    expect(loadConfig(undefined).API_URL).toBe('http://localhost:8000/api/v1');
    expect(loadConfig('localhost:8081').API_URL).toBe('http://localhost:8000/api/v1');
  });

  it('en déduit la racine du serveur et l’adresse du temps réel', () => {
    const config = loadConfig('192.168.1.13:8081');
    expect(config.API_ROOT).toBe('http://192.168.1.13:8000');
    expect(config.WS_BASE).toBe('ws://192.168.1.13:8000');
  });
});
