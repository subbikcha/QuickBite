import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator,
  TouchableOpacity, Modal, TextInput, Alert, SafeAreaView
} from 'react-native';
import axios from 'axios';

const BASE = 'http://localhost';
const STATUS_COLORS = {
  PENDING: '#F59E0B', CONFIRMED: '#3B82F6', PREPARING: '#8B5CF6',
  OUT_FOR_DELIVERY: '#F97316', DELIVERED: '#22C55E', CANCELLED: '#EF4444',
};

export default function OrdersScreen() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [address, setAddress] = useState('');
  const [restaurant, setRestaurant] = useState('');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await axios.get(`${BASE}:8082/orders`);
      setOrders(res.data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch { /* show empty */ }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  const placeOrder = async () => {
    if (!address.trim()) { Alert.alert('Required', 'Enter a delivery address'); return; }
    setSubmitting(true);
    try {
      await axios.post(`${BASE}:8082/orders/u1`, {
        deliveryAddress: address,
        restaurantName: restaurant || 'QuickBite Kitchen',
        notes,
        items: [
          { itemName: 'Classic Burger', category: 'BURGER', quantity: 1, unitPrice: 199 },
          { itemName: 'Cold Drink',     category: 'DRINK',  quantity: 1, unitPrice: 49 },
        ],
      });
      setModalVisible(false);
      setAddress(''); setRestaurant(''); setNotes('');
      load();
    } catch {
      Alert.alert('Error', 'Failed to place order. Check backend.');
    } finally { setSubmitting(false); }
  };

  const cancelOrder = (orderId) => {
    Alert.alert('Cancel Order', 'Cancel this order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes', style: 'destructive',
        onPress: async () => {
          try { await axios.delete(`${BASE}:8082/orders/${orderId}`); load(); }
          catch { Alert.alert('Error', 'Could not cancel.'); }
        },
      },
    ]);
  };

  const formatDate = (iso) => {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <View style={styles.centered}><ActivityIndicator size="large" color="#FF6B35" /></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Orders</Text>
        <TouchableOpacity style={styles.newOrderBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.newOrderText}>+ New</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF6B35" />}
      >
        {orders.length === 0
          ? <Text style={styles.emptyText}>No orders yet. Place your first order!</Text>
          : orders.map(order => {
              const color = STATUS_COLORS[order.status] || '#6B7280';
              const canCancel = ['PENDING', 'CONFIRMED'].includes(order.status);
              return (
                <View key={order.orderId} style={styles.card}>
                  {/* Title + status */}
                  <View style={styles.rowBetween}>
                    <Text style={styles.restaurantName}>{order.restaurantName || 'QuickBite Kitchen'}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: color + '20', borderColor: color }]}>
                      <Text style={[styles.statusText, { color }]}>{order.status}</Text>
                    </View>
                  </View>

                  {/* Order ID */}
                  <Text style={styles.orderId}>#{order.orderId?.slice(0, 8)}</Text>

                  {/* Customer info from user-service (carried at order time) */}
                  <Text style={styles.meta}>👤 {order.userName} · <Text style={styles.tier}>{order.tier}</Text></Text>
                  {order.customerEmail   && <Text style={styles.meta}>✉️  {order.customerEmail}</Text>}
                  {order.contactPhone    && <Text style={styles.meta}>📞 {order.contactPhone}</Text>}
                  {order.deliveryAddress && <Text style={styles.meta}>📍 {order.deliveryAddress}</Text>}

                  {/* Recommendation hint from recommendation-service */}
                  {order.recommendedRestaurantHint && (
                    <View style={styles.hintRow}>
                      <Text style={styles.hintText}>
                        💡 Recommended: <Text style={{ fontWeight: '700' }}>{order.recommendedRestaurantHint}</Text>
                        {order.matchedRecommendation
                          ? ' ✅ You ordered your recommendation!'
                          : ''}
                      </Text>
                    </View>
                  )}

                  {/* Amounts */}
                  <View style={styles.amountRow}>
                    <Text style={styles.meta}>Sub: ₹{order.totalAmount}</Text>
                    <Text style={styles.meta}>Del: ₹{order.deliveryFee}</Text>
                    {order.discountAmount > 0 &&
                      <Text style={[styles.meta, { color: '#22C55E' }]}>-₹{order.discountAmount} pts</Text>}
                    {order.walletDiscount > 0 &&
                      <Text style={[styles.meta, { color: '#8B5CF6' }]}>-₹{order.walletDiscount} 💳</Text>}
                    <Text style={styles.total}>₹{order.finalAmount || order.totalAmount}</Text>
                  </View>

                  {/* Items */}
                  {order.items?.length > 0 && (
                    <View style={styles.itemsList}>
                      {order.items.map((item, i) => (
                        <Text key={i} style={styles.itemText}>
                          • {item.itemName} × {item.quantity} — ₹{(item.unitPrice * item.quantity).toFixed(0)}
                        </Text>
                      ))}
                    </View>
                  )}

                  <View style={styles.rowBetween}>
                    <Text style={styles.dateText}>{formatDate(order.createdAt)}</Text>
                    {canCancel && (
                      <TouchableOpacity onPress={() => cancelOrder(order.orderId)}>
                        <Text style={styles.cancelText}>Cancel</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              );
            })}
        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Place New Order</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Text style={styles.closeBtn}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            <Text style={styles.label}>Delivery Address *</Text>
            <TextInput style={styles.input} placeholder="12 MG Road, Bangalore" value={address}
              onChangeText={setAddress} placeholderTextColor="#9CA3AF" />
            <Text style={styles.label}>Restaurant Name</Text>
            <TextInput style={styles.input} placeholder="Pizza Palace" value={restaurant}
              onChangeText={setRestaurant} placeholderTextColor="#9CA3AF" />
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput style={[styles.input, { height: 70 }]} placeholder="Extra spicy..."
              value={notes} onChangeText={setNotes} multiline placeholderTextColor="#9CA3AF" />
            <View style={styles.defaultItems}>
              <Text style={styles.label}>Default Items Added</Text>
              <Text style={styles.itemText}>• Classic Burger × 1 — ₹199</Text>
              <Text style={styles.itemText}>• Cold Drink × 1 — ₹49</Text>
            </View>
            <View style={styles.infoBox}>
              <Text style={styles.infoText}>💡 Order-service will check your wallet balance and reward points for automatic discounts. Delivery address defaults to your profile address if left blank.</Text>
            </View>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
              onPress={placeOrder} disabled={submitting}
            >
              <Text style={styles.submitText}>{submitting ? 'Placing…' : 'Place Order'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFF8F5' },
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFF8F5' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingTop: 16, backgroundColor: '#FF6B35' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  newOrderBtn: { backgroundColor: '#FFFFFF', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  newOrderText: { color: '#FF6B35', fontWeight: '700', fontSize: 13 },
  emptyText: { color: '#9CA3AF', fontSize: 14, textAlign: 'center', marginTop: 60 },
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 12, padding: 16, marginHorizontal: 16, marginTop: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  restaurantName: { fontSize: 16, fontWeight: '700', color: '#1A1A2E', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, borderWidth: 1 },
  statusText: { fontSize: 10, fontWeight: '700' },
  orderId: { fontSize: 11, color: '#9CA3AF', fontFamily: 'monospace', marginBottom: 4 },
  meta: { fontSize: 12, color: '#6B7280', marginBottom: 2 },
  tier: { fontWeight: '600', color: '#FF6B35' },
  hintRow: { backgroundColor: '#EDE9FE', borderRadius: 8, padding: 8, marginVertical: 6 },
  hintText: { fontSize: 12, color: '#6D28D9' },
  amountRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 6, marginBottom: 4, alignItems: 'center' },
  total: { fontSize: 15, fontWeight: '800', color: '#1A1A2E', marginLeft: 'auto' },
  itemsList: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 8, marginVertical: 6 },
  itemText: { fontSize: 12, color: '#4B5563', marginBottom: 2 },
  dateText: { fontSize: 11, color: '#9CA3AF' },
  cancelText: { fontSize: 12, color: '#EF4444', fontWeight: '600' },
  modal: { flex: 1, backgroundColor: '#FFF8F5' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1A1A2E' },
  closeBtn: { fontSize: 18, color: '#6B7280', padding: 4 },
  modalBody: { padding: 20 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, padding: 12, fontSize: 14, color: '#1A1A2E' },
  defaultItems: { backgroundColor: '#FFF7ED', borderRadius: 10, padding: 12, marginTop: 14 },
  infoBox: { backgroundColor: '#EDE9FE', borderRadius: 10, padding: 12, marginTop: 10 },
  infoText: { fontSize: 12, color: '#6D28D9', lineHeight: 18 },
  submitBtn: { backgroundColor: '#FF6B35', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24, marginBottom: 20 },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
