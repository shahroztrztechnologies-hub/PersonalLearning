import React, { useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Dimensions,
} from 'react-native';

// --- Types ---
interface FeatureItem {
  id: string;
  title: string;
  icon: string;
  color: string;
}

// --- Constants (Senior Tip: Keep magic numbers out of the logic) ---
const SCREEN_PADDING = 20;
const COLUMN_GAP = 12;
const NUM_COLUMNS = 3;
// Calculate dynamic card width for a perfect grid
const CARD_WIDTH =
  (Dimensions.get('window').width -
    SCREEN_PADDING * 2 -
    COLUMN_GAP * (NUM_COLUMNS - 1)) /
  NUM_COLUMNS;

// --- Local Sub-Components (Encapsulation) ---

const Header = () => (
  <View style={styles.header}>
    <View>
      <Text style={styles.greeting}>Hello, Dev! 👋</Text>
      <Text style={styles.subtitle}>Welcome to your new app.</Text>
    </View>
    <TouchableOpacity activeOpacity={0.7} style={styles.profileBadge}>
      <Text>👤</Text>
    </TouchableOpacity>
  </View>
);

const HeroCard = () => (
  <View style={styles.heroCard}>
    <Text style={styles.heroTitle}>Feature Based Setup</Text>
    <Text style={styles.heroBody}>
      Your architecture is ready. Start adding logic in the hooks folder!
    </Text>
    <TouchableOpacity activeOpacity={0.8} style={styles.heroButton}>
      <Text style={styles.heroButtonText}>Get Started</Text>
    </TouchableOpacity>
  </View>
);

const ActionCard = React.memo(
  ({ item, index }: { item: FeatureItem; index: number }) => (
    <TouchableOpacity
      activeOpacity={0.7}
      style={[styles.card, { backgroundColor: item.color }]}
    >
      <Text style={styles.cardIcon}>{item.icon}</Text>
      <Text style={styles.cardText} numberOfLines={1}>
        {item.title} {index}
      </Text>
    </TouchableOpacity>
  ),
);

// Senior Tip: Use FlatList Header for scrolling content above the grid
const ListHeader = () => (
  <>
    <Header />
    <HeroCard />
    <Text style={styles.sectionTitle}>Quick Actions</Text>
  </>
);

// --- Main Screen ---

export const HomeScreen = () => {
  // useMemo ensures this data isn't recreated on every render
  const features: FeatureItem[] = useMemo(
    () => [
      { id: '1', title: 'Analytics', icon: '📊', color: '#E3F2FD' },
      { id: '2', title: 'Messages', icon: '💬', color: '#F3E5F5' },
      { id: '3', title: 'Settings', icon: '⚙️', color: '#FFF3E0' },
      // ... duplicate logic for demo ...
      ...Array(21)
        .fill(null)
        .map((_, i) => ({
          id: `feat-${i + 4}`,
          title: i % 2 === 0 ? 'Analytics' : 'Messages',
          icon: i % 2 === 0 ? '📊' : '💬',
          color: i % 2 === 0 ? '#E3F2FD' : '#F3E5F5',
        })),
    ],
    [],
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <FlatList
        data={features}
        keyExtractor={item => item.id}
        renderItem={({ item, index }) => (
          <ActionCard item={item} index={index} />
        )}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.scrollContent}
        columnWrapperStyle={styles.columnWrapper}
        ListHeaderComponent={ListHeader}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

// --- Styles (The 8pt System) ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  scrollContent: {
    padding: SCREEN_PADDING,
    paddingBottom: 40,
  },
  columnWrapper: {
    justifyContent: 'flex-start',
    gap: COLUMN_GAP, // Modern RN supports gap in FlatList columnWrapper
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  profileBadge: {
    width: 44, // Apple/Android standard for touchable areas
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
  },
  heroCard: {
    backgroundColor: '#6200EE',
    borderRadius: 16,
    padding: 24,
    marginBottom: 32,
  },
  heroTitle: {
    color: '#FFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  heroBody: {
    color: 'rgba(255,255,255,0.85)',
    marginTop: 8,
    lineHeight: 22,
    fontSize: 15,
  },
  heroButton: {
    backgroundColor: '#FFF',
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
  },
  heroButtonText: {
    color: '#6200EE',
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
    color: '#1A1A1A',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.1, // Slightly taller than wide
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  cardText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
  },
});
