import { Link, Stack } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Page introuvable', headerBackTitle: 'Retour' }} />
      <View style={{ paddingHorizontal: 16 }}>
        <Text>Cet écran n'existe pas.</Text>

        <Link href="/">
          <Text>Retour à l'accueil</Text>
        </Link>
      </View>
    </>
  );
}
