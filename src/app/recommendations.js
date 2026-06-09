import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  ActivityIndicator, TouchableOpacity, SafeAreaView, Alert
} from 'react-native';
import axios from 'axios';

const BASE = 'http://localhost';

function RatingStars({ rating }) {
  const full = Math.floor(rating || 0);
  return <Text style={styles.stars}>{'★'.repeat(full)}{'☆'.repeat(5 - full)} {(rating || 0).toFixed(1)}</Text>;
}

export default function RecommendationsScreen() {
  const [recommendations, setRecommendations] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = useCallback(async () => {
    try {
      const [recsRes, restRes, statsRes] = await Promise.allSettled([
        axios.get(`${BASE}:8083/recommendations/user/u1`),
        axios.get(`${BASE}:8083/restaurants`),
        axios.get(`${BASE}:8083/stats`),
      ]);
      if (recsRes.status === 'fulfilled') setRecommendations(recsRes.value.data);
      if (restRes.status === 'fulfilled') setRestaurants(restRes.value.data);
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
    } catch { /* fail silently */ }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await axios.post(`${BASE}:8083/recommendations/generate/u1`);
      setRecommendations(prev => [res.data, ...prev]);
    } catch {
      Alert.alert('Error', 'Could not generate. Check backend.');
    } finally { setGenerating(false); }
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#FF6B35" /></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>For You</Text>
          <Text style={styles.headerSub}>Personalised picks</Text>
        </View>
        <TouchableOpacity style={[styles.genBtn, generating && { opacity: 0.6 }]} onPress={generate} disabled={generating}>
          <Text style={styles.genBtnText}>{generating ? '…' : '✨ Suggest'}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />}
      >
        {/* Stats from recommendation-service */}
        {stats && (
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNum}>{stats.totalRecommendations ?? 0}</Text>
              <Text style={styles.statLbl}>Total Recs</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: '#F59E0B' }]}>{stats.premiumRecommendations ?? 0}</Text>
              <Text style={styles.statLbl}>Premium</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statNum, { color: '#8B5CF6' }]}>{stats.walletUnlockedPremiumCount ?? 0}</Text>
              <Text style={styles.statLbl}>Wallet Unlocked</Text>
            </View>
            {stats.topRestaurant && (
              <View style={styles.statItem}>
                <Text style={[styles.statNum, { fontSize: 11 }]} numberOfLines={1}>{stats.topRestaurant}</Text>
                <Text style={styles.statLbl}>Top Pick</Text>
              </View>
            )}
          </View>
        )}

        {recommendations.length > 0 && (
          <>
            <Text style={styles.section}>Your Recommendations</Text>
            {recommendations.map(rec => (
              <View key={rec.id} style={styles.recCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.recRestaurant}>{rec.restaurant}</Text>
                  <View style={styles.boostBadge}>
                    <Text style={styles.boostText}>🚀 +{rec.boostScore}</Text>
                  </View>
                </View>

                <Text style={styles.meta}>
                  For {rec.userName} · <Text style={styles.tier}>{rec.tier}</Text>
                </Text>

                {/* Cross-service data from user-service (carried into recommendation) */}
                <View style={styles.row}>
                  {rec.userCity && <Text style={styles.metaChip}>📍 {rec.userCity}</Text>}
                  {rec.userPhone && <Text style={styles.metaChip}>📞 {rec.userPhone}</Text>}
                  {rec.walletUnlockedPremium && (
                    <Text style={styles.walletChip}>💳 Wallet unlocked premium</Text>
                  )}
                </View>

                {/* Cross-service data from order-service (order item analysis) */}
                {(rec.dominantCuisineFromOrders || rec.deliveredOrderCount > 0) && (
                  <View style={styles.orderInsight}>
                    {rec.dominantCuisineFromOrders && (
                      <Text style={styles.insightText}>
                        🍽 Prefers <Text style={{ fontWeight: '700' }}>{rec.dominantCuisineFromOrders}</Text> based on past orders
                      </Text>
                    )}
                    {rec.deliveredOrderCount > 0 && (
                      <Text style={styles.insightText}>
                        📦 {rec.deliveredOrderCount} delivered orders · avg ₹{rec.avgSpendFromOrders}
                      </Text>
                    )}
                  </View>
                )}

                <View style={styles.row}>
                  {rec.cuisineType && <View style={styles.cuisineBadge}><Text style={styles.cuisineText}>{rec.cuisineType}</Text></View>}
                  {rec.rating && <RatingStars rating={rec.rating} />}
                  {rec.deliveryTime && <Text style={styles.meta}>⏱ {rec.deliveryTime}m</Text>}
                </View>
              </View>
            ))}
          </>
        )}

        <Text style={styles.section}>All Restaurants</Text>
        {restaurants.map(r => (
          <View key={r.id} style={styles.restaurantCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.restaurantName}>{r.name}</Text>
              {r.isPremiumOnly && <View style={styles.premiumBadge}><Text style={styles.premiumText}>PREMIUM</Text></View>}
            </View>
            <View style={styles.row}>
              <View style={styles.cuisineBadge}><Text style={styles.cuisineText}>{r.cuisineType}</Text></View>
              <RatingStars rating={r.rating} />
            </View>
            <View style={styles.row}>
              <Text style={styles.meta}>⏱ {r.avgDeliveryTime}m</Text>
              <Text style={styles.meta}>₹{r.basePrice}+</Text>
            </View>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF8F5' },
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 16, backgroundColor: '#FF6B35' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  headerSub: { fontSize: 12, color: '#FFE8E0', marginTop: 2 },
  genBtn: { backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  genBtnText: { color: '#FF6B35', fontWeight: '700', fontSize: 13 },
  statsRow: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 16,
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 16, fontWeight: '800', color: '#1A1A2E' },
  statLbl: { fontSize: 9, color: '#9CA3AF', marginTop: 2, textAlign: 'center' },
  section: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', paddingHorizontal: 20, marginTop: 20, marginBottom: 10 },
  recCard: {
    backgroundColor: '#FFFBF5', borderRadius: 12, padding: 16,
    marginHorizontal: 16, marginBottom: 10, borderWidth: 1, borderColor: '#FED7AA',
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  recRestaurant: { fontSize: 16, fontWeight: '700', color: '#1A1A2E' },
  boostBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  boostText: { fontSize: 11, fontWeight: '700', color: '#D97706' },
  meta: { fontSize: 12, color: '#6B7280' },
  tier: { fontWeight: '600', color: '#FF6B35' },
  stars: { fontSize: 12, color: '#F59E0B' },
  metaChip: { fontSize: 11, color: '#6B7280', backgroundColor: '#F3F4F6', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  walletChip: { fontSize: 11, color: '#7C3AED', backgroundColor: '#EDE9FE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  orderInsight: { backgroundColor: '#F0FDF4', borderRadius: 8, padding: 8, marginTop: 6 },
  insightText: { fontSize: 12, color: '#166534', marginBottom: 2 },
  cuisineBadge: { backgroundColor: '#FF6B3515', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  cuisineText: { fontSize: 10, fontWeight: '700', color: '#FF6B35' },
  restaurantCard: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginHorizontal: 16, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
  },
  restaurantName: { fontSize: 15, fontWeight: '700', color: '#1A1A2E' },
  premiumBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  premiumText: { fontSize: 10, fontWeight: '800', color: '#D97706' },
});
