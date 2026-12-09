import { render, screen, userEvent } from '@testing-library/react-native';

import { SignInForm } from '@/components/sign-in-form';

// Le vrai contexte d'auth parle au back : ici on le remplace pour observer ce que l'écran lui demande.
const mockAuth = {
  login: jest.fn(),
  register: jest.fn(),
  loginWithGoogle: jest.fn(),
  loginWithApple: jest.fn(),
  clearError: jest.fn(),
  isLoading: false,
  error: null as string | null,
};
jest.mock('@/providers/AuthContext', () => ({ useAuth: () => mockAuth }));

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

// Module natif absent dans Jest.
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { configure: jest.fn(), hasPlayServices: jest.fn(), signIn: jest.fn() },
  statusCodes: {},
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockAuth.register.mockResolvedValue({ ok: true });
  mockAuth.isLoading = false;
  mockAuth.error = null;
});

describe('écran de connexion', () => {
  it('demande l’email ou le pseudo si le joueur valide sans rien remplir', async () => {
    const user = userEvent.setup();
    await render(<SignInForm />);

    await user.press(screen.getByText('Se connecter'));

    expect(screen.getByText('Email ou pseudo requis.')).toBeOnTheScreen();
    expect(mockAuth.login).not.toHaveBeenCalled();
  });

  it('demande le mot de passe s’il manque', async () => {
    const user = userEvent.setup();
    await render(<SignInForm />);

    await user.type(screen.getByPlaceholderText('Email ou pseudo'), 'pilote@exemple.test');
    await user.press(screen.getByText('Se connecter'));

    expect(screen.getByText('Mot de passe requis.')).toBeOnTheScreen();
    expect(mockAuth.login).not.toHaveBeenCalled();
  });

  it('envoie l’identifiant sans espaces et le mot de passe', async () => {
    const user = userEvent.setup();
    await render(<SignInForm />);

    await user.type(screen.getByPlaceholderText('Email ou pseudo'), '  pilote@exemple.test ');
    await user.type(screen.getByPlaceholderText('Mot de passe'), 'MotDePasse1!');
    await user.press(screen.getByText('Se connecter'));

    expect(mockAuth.login).toHaveBeenCalledWith('pilote@exemple.test', 'MotDePasse1!');
  });

  it('laisse entrer sans compte', async () => {
    const user = userEvent.setup();
    await render(<SignInForm />);

    await user.press(screen.getByText('Continuer sans compte'));

    expect(mockRouter.replace).toHaveBeenCalledWith('/(tabs)');
  });
});

describe('écran d’inscription', () => {
  async function openRegister() {
    const user = userEvent.setup();
    await render(<SignInForm />);
    await user.press(screen.getByText('Inscription'));
    return user;
  }

  it('affiche les champs propres à l’inscription', async () => {
    await openRegister();

    expect(screen.getByPlaceholderText('Pseudo')).toBeOnTheScreen();
    expect(screen.getByPlaceholderText('Confirmer le mot de passe')).toBeOnTheScreen();
    expect(screen.getByText("S'inscrire")).toBeOnTheScreen();
  });

  it('refuse un email mal formé', async () => {
    const user = await openRegister();

    await user.type(screen.getByPlaceholderText('Email'), 'pas-un-email');
    await user.press(screen.getByText("S'inscrire"));

    expect(screen.getByText('Format email invalide (exemple: nom@domaine.com).')).toBeOnTheScreen();
    expect(mockAuth.register).not.toHaveBeenCalled();
  });

  it('refuse deux mots de passe différents', async () => {
    const user = await openRegister();

    await user.type(screen.getByPlaceholderText('Email'), 'pilote@exemple.test');
    await user.type(screen.getByPlaceholderText('Pseudo'), 'Pilote');
    await user.type(screen.getByPlaceholderText('Mot de passe'), 'MotDePasse1!');
    await user.type(screen.getByPlaceholderText('Confirmer le mot de passe'), 'Autre1!xx');
    await user.press(screen.getByText("S'inscrire"));

    expect(screen.getByText('Les mots de passe ne correspondent pas.')).toBeOnTheScreen();
    expect(mockAuth.register).not.toHaveBeenCalled();
  });

  it('crée le compte quand tout est valide', async () => {
    const user = await openRegister();

    await user.type(screen.getByPlaceholderText('Email'), 'pilote@exemple.test');
    await user.type(screen.getByPlaceholderText('Pseudo'), 'Pilote');
    await user.type(screen.getByPlaceholderText('Mot de passe'), 'MotDePasse1!');
    await user.type(screen.getByPlaceholderText('Confirmer le mot de passe'), 'MotDePasse1!');
    await user.press(screen.getByText("S'inscrire"));

    expect(mockAuth.register).toHaveBeenCalledWith({
      email: 'pilote@exemple.test',
      username: 'Pilote',
      password: 'MotDePasse1!',
      confirmPassword: 'MotDePasse1!',
    });
    expect(screen.getByText('Compte créé avec succès.')).toBeOnTheScreen();
  });
});
