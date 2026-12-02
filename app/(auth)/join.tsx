import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { registerCashier } from '../../src/data';
import { authError } from '../../src/errors';
import { firebaseConfigured } from '../../src/firebase';
import { startDemo } from '../../src/demo';
import { Button, Card, Input, styles } from '../../src/ui';

export default function Join() {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await registerCashier(name, email, password, code);
    } catch (e) {
      setError(authError(e));
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: 50 }]} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Unirme como cajero</Text>
          <Text style={styles.subtitle}>
            Funciona en iPhone y Android. Escucharás cada pago que reciba el negocio.
          </Text>
          <Input label="Código del negocio" value={code} onChangeText={(t) => setCode(t.toUpperCase())} autoCapitalize="characters" maxLength={6} placeholder="ABC123" />
          <Input label="Tu nombre" value={name} onChangeText={setName} />
          <Input label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Input label="Contraseña (mín. 6 caracteres)" value={password} onChangeText={setPassword} secureTextEntry />
          {!firebaseConfigured && (
            <Card style={{ backgroundColor: '#FFF4E5' }}>
              <Text style={styles.muted}>
                🔌 El registro se activará cuando la app esté conectada al servidor. Mientras tanto puedes ver la demostración.
              </Text>
              <Button title="👀 Ver demostración" onPress={() => startDemo('cashier')} />
            </Card>
          )}
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button title="Unirme" onPress={submit} loading={loading} disabled={!firebaseConfigured || code.length !== 6 || !name.trim() || !email || password.length < 6} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
