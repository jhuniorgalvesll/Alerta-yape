import { Redirect, Stack } from 'expo-router';
import { useSession } from '../../src/session';

export default function AuthLayout() {
  const { ready, user, profile } = useSession();
  if (ready && user && profile) return <Redirect href="/(app)/today" />;
  return <Stack screenOptions={{ headerTitle: '', headerShadowVisible: false, headerTransparent: true }} />;
}
