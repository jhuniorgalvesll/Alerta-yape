import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { startDemo } from '../../src/demo';
import { firebaseConfigured } from '../../src/firebase';
import { Button, Card, colors, styles } from '../../src/ui';

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', marginBottom: 14 }}>
      <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
        <Text style={{ color: '#fff', fontWeight: '800' }}>{n}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.text, { fontWeight: '700' }]}>{title}</Text>
        <Text style={styles.muted}>{children}</Text>
      </View>
    </View>
  );
}

/** Explica, paso a paso, cómo se registra el dueño y cómo se unen los cajeros. */
export default function Guide() {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: 50 }]}>
        <Text style={styles.title}>¿Cómo empiezo?</Text>
        <Text style={styles.subtitle}>AlertaPago tiene dos tipos de cuenta: el dueño crea el negocio y los cajeros se unen con un código.</Text>

        {!firebaseConfigured && (
          <Card style={{ backgroundColor: '#FFF4E5' }}>
            <Text style={[styles.text, { fontWeight: '700' }]}>⚠️ Todavía no puedes registrarte</Text>
            <Text style={styles.muted}>
              Esta versión aún no está conectada al servidor. Cuando se configure, instala la actualización (la app te
              avisará) y podrás crear tu cuenta. Mientras tanto, mira cómo funciona con la demostración.
            </Text>
            <Button title="👀 Ver demostración" onPress={() => startDemo('owner')} />
          </Card>
        )}

        <Card>
          <Text style={styles.h2}>👑 Si eres el dueño del negocio</Text>
          <Step n={1} title="Usa el celular Android del negocio">Es el que recibe las notificaciones de Yape y Plin.</Step>
          <Step n={2} title="Toca “Soy dueño: crear mi negocio”">Escribe el nombre del negocio, tu nombre, tu correo y una contraseña (mínimo 6 caracteres).</Step>
          <Step n={3} title="Da el permiso de notificaciones">En Ajustes toca “Dar permiso” y activa AlertaPago. Así detecta los pagos.</Step>
          <Step n={4} title="Quita la restricción de batería">Para que Android no detenga la app en segundo plano.</Step>
          <Step n={5} title="Prueba">En Ajustes toca “🔔 Probar alerta”. Debes escuchar “Yape recibido…”.</Step>
          <Step n={6} title="Invita a tus cajeros">En Ajustes copia tu código de 6 letras y compártelo.</Step>
        </Card>

        <Card>
          <Text style={styles.h2}>🧑‍💼 Si eres cajero</Text>
          <Step n={1} title="Pide el código al dueño">Son 6 letras y números, por ejemplo ABC123.</Step>
          <Step n={2} title="Toca “Soy cajero: unirme con un código”">Escribe el código, tu nombre, tu correo y una contraseña.</Step>
          <Step n={3} title="Deja la app abierta">Cada pago del negocio sonará en tu celular. En iPhone toca “Activar el sonido”.</Step>
        </Card>

        <Card>
          <Text style={styles.h2}>🔑 ¿Ya tienes cuenta?</Text>
          <Text style={styles.muted}>Vuelve atrás e ingresa con tu correo y contraseña. Tu sesión queda guardada.</Text>
        </Card>

        <Button title="Crear mi negocio (dueño)" onPress={() => router.replace('/(auth)/register')} disabled={!firebaseConfigured} />
        <Button title="Unirme con un código (cajero)" variant="secondary" onPress={() => router.replace('/(auth)/join')} disabled={!firebaseConfigured} style={{ marginTop: 10 }} />
        <Button title="Volver" variant="secondary" onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'))} style={{ marginTop: 10 }} />
      </ScrollView>
    </SafeAreaView>
  );
}
