import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  ActivityIndicator, TouchableOpacity
} from 'react-native';
import axios from 'axios';

const BASE = 'http://localhost';

const STATUS_COLORS = {
  PENDING: '#F59E0B', CONFIRMED: '#3B82F6', PREPARING: '#8B5CF6',
  OUT_FOR_DELIVERY: '#F97316', DELIVERED: '#22C55E', CANCELLED: '#EF4444',
};

function RatingStars({ rating }) {
  const full = Math.floor(rating || 0);
  return <Text style={styles.stars}>{'★'.repeat(full)}{'☆'.repeat(5 - full)} {(rating || 0).toFixed(1)}</Text>;
}

function RestaurantCard({ item }) {
  return (
    <View style={styles.restaurantCard}>
      <View style={styles.cuisineBadge}>
        <Text style={styles.cuisineText}>{item.cuisineType}</Text>
      </View>
      <Text style={styles.restaurantName}>{item.name}</Text>
      <RatingStars rating={item.rating} />
      <View style={styles.row}>
        <Text style={styles.meta}>⏱ {item.avgDeliveryTime}m</Text>
        <Text style={styles.meta}>₹{item.basePrice}+</Text>
        {item.isPremiumOnly && <Text style={styles.premiumPill}>PREMIUM</Text>}
      </View>
    </View>
  );
}

function StatsRow({ stats }) {
  if (!stats) return null;
  return (
    <View style={styles.statsContainer}>
      <View style={styles.statItem}>
        <Text style={styles.statNum}>{stats.totalOrders}</Text>
        <Text style={styles.statLbl}>Orders</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={[styles.statNum, { color: '#22C55E' }]}>{stats.deliveredOrders}</Text>
        <Text style={styles.statLbl}>Delivered</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.statNum}>₹{stats.totalRevenue ?? 0}</Text>
        <Text style={styles.statLbl}>Revenue</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={[styles.statNum, { color: '#8B5CF6' }]}>{stats.recommendationMatchedOrders ?? 0}</Text>
        <Text style={styles.statLbl}>Rec Matched</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const [restaurants, setRestaurants] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [restRes, ordersRes, statsRes] = await Promise.allSettled([
        axios.get(`${BASE}:8083/restaurants`),
        axios.get(`${BASE}:8082/orders`),
        axios.get(`${BASE}:8082/orders/stats`),
      ]);
      if (restRes.status === 'fulfilled') setRestaurants(restRes.value.data.slice(0, 4));
      if (ordersRes.status === 'fulfilled')
        setOrders(ordersRes.value.data
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .slice(0, 3));
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
    } catch {
      setError('Could not load data. Make sure backends are running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#FF6B35" /></View>;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />}
    >
      <View style={styles.hero}>
        <Text style={styles.appTitle}>QuickBite 🍔</Text>
        <Text style={styles.subtitle}>Delicious food, delivered fast</Text>
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      <StatsRow stats={stats} />

      <Text style={styles.section}>Featured Restaurants</Text>
      {restaurants.length === 0
        ? <Text style={styles.emptyText}>No restaurants loaded</Text>
        : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
            {restaurants.map(r => <RestaurantCard key={r.id} item={r} />)}
          </ScrollView>
        )}

      <Text style={styles.section}>Recent Orders</Text>
      {orders.length === 0
        ? <Text style={styles.emptyText}>No orders yet</Text>
        : orders.map(o => {
            const color = STATUS_COLORS[o.status] || '#6B7280';
            return (
              <View key={o.orderId} style={styles.orderCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.orderTitle}>{o.restaurantName || 'QuickBite Kitchen'}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: color + '20', borderColor: color }]}>
                    <Text style={[styles.statusText, { color }]}>{o.status}</Text>
                  </View>
                </View>
                <View style={styles.row}>
                  <Text style={styles.meta}>👤 {o.userName}</Text>
                  {o.contactPhone && <Text style={styles.meta}>📞 {o.contactPhone}</Text>}
                </View>
                {o.matchedRecommendation && (
                  <View style={styles.recMatchBadge}>
                    <Text style={styles.recMatchText}>✨ Matches your recommendation</Text>
                  </View>
                )}
                <View style={styles.row}>
                  <Text style={styles.meta}>₹{o.finalAmount || o.totalAmount}</Text>
                  {o.walletDiscount > 0 && (
                    <Text style={[styles.meta, { color: '#8B5CF6' }]}>💳 -₹{o.walletDiscount} wallet</Text>
                  )}
                </View>
              </View>
            );
          })}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F5' },
  hero: { paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, backgroundColor: '#FF6B35' },
  appTitle: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF' },
  subtitle: { fontSize: 14, color: '#FFE8E0', marginTop: 4 },
  statsContainer: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 16, marginBottom: 4,
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '800', color: '#1A1A2E' },
  statLbl: { fontSize: 10, color: '#9CA3AF', marginTop: 2, textAlign: 'center' },
  section: { fontSize: 20, fontWeight: '700', color: '#1A1A2E', paddingHorizontal: 20, marginTop: 20, marginBottom: 12 },
  hScroll: { paddingLeft: 20, marginBottom: 8 },
  restaurantCard: {
    width: 180, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginRight: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 2,
  },
  cuisineBadge: { alignSelf: 'flex-start', backgroundColor: '#FF6B3520', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 6 },
  cuisineText: { fontSize: 10, fontWeight: '700', color: '#FF6B35' },
  restaurantName: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  stars: { fontSize: 12, color: '#F59E0B', marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  meta: { fontSize: 12, color: '#6B7280' },
  premiumPill: { fontSize: 9, fontWeight: '800', color: '#F59E0B', backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  orderCard: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginHorizontal: 16, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
  },
  orderTitle: { fontSize: 15, fontWeight: '700', color: '#1A1A2E', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '700' },
  recMatchBadge: { backgroundColor: '#EDE9FE', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 4 },
  recMatchText: { fontSize: 11, color: '#7C3AED', fontWeight: '600' },
  errorText: { color: '#EF4444', fontSize: 13, textAlign: 'center', marginVertical: 12, paddingHorizontal: 20 },
  emptyText: { color: '#9CA3AF', fontSize: 13, paddingHorizontal: 20, marginBottom: 8 },
});
