import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  ActivityIndicator, TouchableOpacity, SafeAreaView, Alert
} from 'react-native';
import axios from 'axios';

const BASE = 'http://localhost';

const TIER_COLORS = {
  premium:  { bg: '#FEF3C7', text: '#D97706', border: '#FCD34D' },
  standard: { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' },
  new:      { bg: '#F3F4F6', text: '#6B7280', border: '#D1D5DB' },
};

function TierBadge({ tier }) {
  const c = TIER_COLORS[tier?.toLowerCase()] || TIER_COLORS['new'];
  return (
    <View style={[styles.tierBadge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.tierText, { color: c.text }]}>{tier?.toUpperCase()}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const [user, setUser]           = useState(null);
  const [allUsers, setAllUsers]   = useState([]);
  const [pref, setPref]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy]           = useState(false);

  const load = useCallback(async () => {
    try {
      const [userRes, allRes, prefRes] = await Promise.allSettled([
        axios.get(`${BASE}:8081/users/u1`),
        axios.get(`${BASE}:8081/users`),
        axios.get(`${BASE}:8083/preferences/u1`),
      ]);
      if (userRes.status === 'fulfilled') {
        const userData = userRes.value.data;
        if (userData && userData.walletBalance != null) {
          userData.walletBalance = userData.walletBalance * 0.01;
        }
        setUser(userData);
      }
      if (allRes.status  === 'fulfilled') {
        const allData = allRes.value.data;
        if (Array.isArray(allData)) {
          allData.forEach(u => {
            if (u && u.walletBalance != null) {
              u.walletBalance = u.walletBalance * 0.01;
            }
          });
        }
        setAllUsers(allData);
      }
      if (prefRes.status === 'fulfilled') setPref(prefRes.value.data);
    } catch { /* fail silently */ }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const addRewards = async () => {
    setBusy(true);
    try {
      const res = await axios.post(`${BASE}:8081/users/u1/rewards`, { points: 50 });
      setUser(res.data);
      Alert.alert('Points Added', '+50 reward points!');
    } catch { Alert.alert('Error', 'Could not add points.'); }
    finally { setBusy(false); }
  };

  const topUpWallet = async () => {
    setBusy(true);
    try {
      const res = await axios.post(`${BASE}:8081/users/u1/wallet/topup`, { amount: 200 });
      const topupData = res.data;
      if (topupData && topupData.walletBalance != null) {
        topupData.walletBalance = topupData.walletBalance * 0.01;
      }
      setUser(topupData);
      Alert.alert('Wallet Topped Up', '₹200 added!');
    } catch { Alert.alert('Error', 'Could not top up wallet.'); }
    finally { setBusy(false); }
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#FF6B35" /></View>;

  const initials = (user?.userName || '?').slice(0, 2).toUpperCase();
  const walletBalance = user?.walletBalance || 0;
  const premiumUnlockEligible = walletBalance >= 500;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />}
      >
        {user ? (
          <>
            {/* Avatar + core identity */}
            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <Text style={styles.name}>{user.userName}</Text>
              <TierBadge tier={user.tier} />

              {/* All fields from user-service */}
              <View style={styles.infoGrid}>
                {user.email       && <Text style={styles.infoRow}>✉️  {user.email}</Text>}
                {user.phoneNumber && <Text style={styles.infoRow}>📞 {user.phoneNumber}</Text>}
                {user.address     && <Text style={styles.infoRow}>📍 {user.address}</Text>}
              </View>
            </View>

            {/* Wallet + rewards stats */}
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>⭐ {user.rewardPoints}</Text>
                <Text style={styles.statLabel}>Reward Points</Text>
                {user.rewardPoints >= 100 && (
                  <Text style={styles.statHint}>Qualifies for ₹50 order discount</Text>
                )}
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>₹{walletBalance.toFixed(0)}</Text>
                <Text style={styles.statLabel}>Wallet Balance</Text>
                {premiumUnlockEligible
                  ? <Text style={[styles.statHint, { color: '#7C3AED' }]}>💳 Unlocks premium restaurants</Text>
                  : <Text style={styles.statHint}>₹{(500 - walletBalance).toFixed(0)} more to unlock premium</Text>}
              </View>
            </View>

            {/* Recommendation preference from recommendation-service */}
            {pref && (
              <View style={styles.prefCard}>
                <Text style={styles.prefTitle}>📊 Your Taste Profile</Text>
                <Text style={styles.prefTitle}>From recommendation-service × order-service analysis</Text>
                <View style={styles.prefGrid}>
                  {pref.preferredCuisine && (
                    <View style={styles.prefItem}>
                      <Text style={styles.prefVal}>{pref.preferredCuisine}</Text>
                      <Text style={styles.prefLbl}>Fav Cuisine</Text>
                    </View>
                  )}
                  <View style={styles.prefItem}>
                    <Text style={styles.prefVal}>{pref.deliveredOrders ?? pref.totalOrders ?? 0}</Text>
                    <Text style={styles.prefLbl}>Delivered</Text>
                  </View>
                  <View style={styles.prefItem}>
                    <Text style={styles.prefVal}>₹{pref.avgSpend ?? 0}</Text>
                    <Text style={styles.prefLbl}>Avg Spend</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity style={[styles.actionBtn, busy && { opacity: 0.6 }]} onPress={addRewards} disabled={busy}>
                <Text style={styles.actionIcon}>⭐</Text>
                <Text style={styles.actionText}>+50 Points</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.actionBtn, styles.walletBtn, busy && { opacity: 0.6 }]} onPress={topUpWallet} disabled={busy}>
                <Text style={styles.actionIcon}>💳</Text>
                <Text style={[styles.actionText, { color: '#1D4ED8' }]}>Top Up ₹200</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <Text style={styles.errorText}>Could not load profile. Check user-service.</Text>
        )}

        {/* All customers — from user-service */}
        <Text style={styles.section}>All Customers</Text>
        {allUsers.map(u => {
          const c = TIER_COLORS[u.tier?.toLowerCase()] || TIER_COLORS['new'];
          return (
            <View key={u.userId} style={styles.userRow}>
              <View style={styles.smallAvatar}>
                <Text style={styles.smallInitials}>{(u.userName || '?').slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userName}>{u.userName}</Text>
                <Text style={styles.userMeta}>{u.email}</Text>
                {u.phoneNumber && <Text style={styles.userMeta}>{u.phoneNumber}</Text>}
              </View>
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <View style={[styles.miniTier, { backgroundColor: c.bg, borderColor: c.border }]}>
                  <Text style={[styles.miniTierText, { color: c.text }]}>{u.tier?.toUpperCase()}</Text>
                </View>
                <Text style={styles.pointsText}>⭐ {u.rewardPoints} · ₹{u.walletBalance?.toFixed(0) ?? 0}</Text>
              </View>
            </View>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF8F5' },
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F5' },
  header: { padding: 20, paddingTop: 16, backgroundColor: '#FF6B35' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  profileCard: {
    backgroundColor: '#FFFFFF', marginHorizontal: 16, marginTop: 20, borderRadius: 16, padding: 24, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#FF6B35', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 30, fontWeight: '800', color: '#FFFFFF' },
  name: { fontSize: 22, fontWeight: '800', color: '#1A1A2E', marginBottom: 8 },
  tierBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, borderWidth: 1, marginBottom: 12 },
  tierText: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  infoGrid: { width: '100%', marginTop: 8 },
  infoRow: { fontSize: 13, color: '#6B7280', marginBottom: 4, textAlign: 'center' },
  statsRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 12, gap: 10 },
  statCard: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  statValue: { fontSize: 18, fontWeight: '800', color: '#1A1A2E', marginBottom: 4 },
  statLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },
  statHint: { fontSize: 10, color: '#22C55E', marginTop: 4, textAlign: 'center' },
  prefCard: {
    backgroundColor: '#F0FDF4', marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: '#BBF7D0',
  },
  prefTitle: { fontSize: 13, fontWeight: '700', color: '#166534', marginBottom: 10 },
  prefGrid: { flexDirection: 'row', gap: 12 },
  prefItem: { flex: 1, alignItems: 'center' },
  prefVal: { fontSize: 15, fontWeight: '800', color: '#166534' },
  prefLbl: { fontSize: 10, color: '#4ADE80', marginTop: 2 },
  actionsRow: { flexDirection: 'row', marginHorizontal: 16, marginTop: 12, gap: 10 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFF7ED', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#FED7AA', gap: 6,
  },
  walletBtn: { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' },
  actionIcon: { fontSize: 16 },
  actionText: { fontSize: 13, fontWeight: '700', color: '#D97706' },
  section: { fontSize: 18, fontWeight: '700', color: '#1A1A2E', paddingHorizontal: 20, marginTop: 24, marginBottom: 10 },
  userRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    marginHorizontal: 16, marginBottom: 8, borderRadius: 10, padding: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 2, elevation: 1,
  },
  smallAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#FF6B35', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  smallInitials: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  userInfo: { flex: 1 },
  userName: { fontSize: 14, fontWeight: '600', color: '#1A1A2E' },
  userMeta: { fontSize: 11, color: '#9CA3AF' },
  miniTier: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1 },
  miniTierText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  pointsText: { fontSize: 11, fontWeight: '600', color: '#F59E0B' },
  errorText: { color: '#EF4444', fontSize: 13, textAlign: 'center', marginTop: 40 },
});
