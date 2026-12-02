import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { login } from '../../src/data';
import { startDemo } from '../../src/demo';
import { firebaseConfigured } from '../../src/firebase';
import { authError } from '../../src/errors';
import { Button, Card, Input, styles } from '../../src/ui';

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
            <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 26 }} />
            <Text style={[styles.title, { marginTop: 16 }]}>AlertaPago</Text>
            <Text style={[styles.subtitle, { textAlign: 'center' }]}>
              Escucha cada Yape y Plin al instante.{'\n'}Sin capturas falsas, sin pedir el celular.
            </Text>
          </View>
          {!firebaseConfigured && (
            <Card style={{ backgroundColor: '#FFF4E5' }}>
              <Text style={[styles.text, { fontWeight: '700' }]}>🔌 La app aún no está conectada al servidor</Text>
              <Text style={styles.muted}>
                Por eso todavía no puedes registrarte ni ingresar. Cuando esté lista, la app te avisará para actualizar.
                Mientras tanto, prueba la demostración: verás el panel completo con pagos de ejemplo.
              </Text>
              <Button title="👀 Ver demostración (dueño)" onPress={() => startDemo('owner')} />
              <Button title="Ver demostración (cajero)" variant="secondary" onPress={() => startDemo('cashier')} style={{ marginTop: 8 }} />
            </Card>
          )}
          <Input label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          <Input label="Contraseña" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button title="Ingresar" onPress={submit} loading={loading} disabled={!email || !password} />
          <Text style={[styles.muted, { textAlign: 'center', marginTop: 24 }]}>¿No tienes cuenta?</Text>
          <Button title="Soy dueño: crear mi negocio" variant="secondary" onPress={() => router.push('/(auth)/register')} style={{ marginTop: 8 }} />
          <Button title="Soy cajero: unirme con un código" variant="secondary" onPress={() => router.push('/(auth)/join')} style={{ marginTop: 12 }} />
          <Button title="📖 ¿Cómo me registro? Ver pasos" variant="secondary" onPress={() => router.push('/(auth)/guide')} style={{ marginTop: 12 }} />
          {firebaseConfigured && (
            <Text onPress={() => startDemo('owner')} style={[styles.muted, { textAlign: 'center', marginTop: 18, textDecorationLine: 'underline' }]}>
              Ver una demostración sin registrarme
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
