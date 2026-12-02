import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useSession } from '../src/session';
import { colors, styles } from '../src/ui';

export default function Index() {
  const { ready, user } = useSession();
  if (!ready) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;
  return <Redirect href={user ? '/(app)/today' : '/(auth)/login'} />;
}
