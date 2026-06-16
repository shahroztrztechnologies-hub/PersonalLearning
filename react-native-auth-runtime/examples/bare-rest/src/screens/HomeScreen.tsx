import {Button, StyleSheet, Text, View} from 'react-native';
import {useAuth} from 'react-native-auth-runtime';

type User = {
  id: string;
  email: string;
};

export function HomeScreen() {
  const {user, logout} = useAuth<User>();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Session restored</Text>
      <Text style={styles.label}>User ID</Text>
      <Text style={styles.value}>{user?.id ?? '—'}</Text>
      <Text style={styles.label}>Email</Text>
      <Text style={styles.value}>{user?.email ?? '—'}</Text>
      <View style={styles.spacer} />
      <Text style={styles.hint}>
        Kill and reopen the app to verify Keychain session restore.
      </Text>
      <Button title="Sign out" onPress={() => logout()} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 24,
  },
  label: {
    color: '#666',
    marginTop: 8,
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
  },
  spacer: {
    height: 24,
  },
  hint: {
    color: '#888',
    fontSize: 12,
    marginBottom: 16,
  },
});
