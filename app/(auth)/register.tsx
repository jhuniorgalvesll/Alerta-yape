import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { registerOwner } from '../../src/data';
import { authError } from '../../src/errors';
import { Button, Input, styles } from '../../src/ui';

export default function Register() {
  const [businessName, setBusinessName] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    setLoading(true);
    try {
      await registerOwner(name, email, password, businessName);
    } catch (e) {
      setError(authError(e));
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.content, { paddingTop: 50 }]} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Crea tu negocio</Text>
          <Text style={styles.subtitle}>
            Instala la app en el celular Android donde llegan tus Yape y Plin. Luego invita a tus cajeros con un código.
          </Text>
          <Input label="Nombre del negocio" value={businessName} onChangeText={setBusinessName} placeholder="Bodega Doña Rosa" />
          <Input label="Tu nombre" value={name} onChangeText={setName} autoComplete="name" />
          <Input label="Correo" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Input label="Contraseña (mín. 6 caracteres)" value={password} onChangeText={setPassword} secureTextEntry />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <Button
            title="Crear cuenta"
            onPress={submit}
            loading={loading}
            disabled={!businessName.trim() || !name.trim() || !email || password.length < 6}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
