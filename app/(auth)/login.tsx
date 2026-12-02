import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { login } from '../../src/data';
import { firebaseConfigured } from '../../src/firebase';
import { authError } from '../../src/errors';
import { Button, colors, Input, styles } from '../../src/ui';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await login(email, password);
    } catch (e) {
      setError(authError(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: 60 }]} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 30 }}>
            <View style={{ width: 84, height: 84, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 44 }}>🔔</Text>
            </View>
            <Text style={[styles.title, { marginTop: 16 }]}>AlertaPago</Text>
            <Text style={[styles.subtitle, { textAlign: 'center' }]}>
              Escucha cada Yape y Plin al instante.{'\n'}Sin capturas falsas, sin pedir el celular.
            </Text>
          </View>
          {!firebaseConfigured && (
            <Text style={styles.error}>Falta configurar Firebase: copia .env.example a .env y completa los datos.</Text>
          )}
          <Input label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Input label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button title="Ingresar" onPress={submit} loading={loading} disabled={!email || !password} />
          <Button title="Soy dueño: crear mi negocio" variant="secondary" onPress={() => router.push('/(auth)/register')} style={{ marginTop: 24 }} />
          <Button title="Soy cajero: unirme con un código" variant="secondary" onPress={() => router.push('/(auth)/join')} style={{ marginTop: 12 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
