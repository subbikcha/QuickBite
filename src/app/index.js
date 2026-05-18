import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView
} from 'react-native';

import axios from 'axios';

export default function HomeScreen() {

  const [orders, setOrders] = useState([]);

  const [recommendations, setRecommendations] = useState([]);

  const BASE_URL = 'http://localhost';

  useEffect(() => {

    loadOrders();

    loadRecommendations();

  }, []);

  const loadOrders = async () => {

    try {

      const response = await axios.get(
          `${BASE_URL}:8082/orders`
      );

      setOrders(response.data);

    } catch(error) {

      console.log(error);

    }
  };

  const loadRecommendations = async () => {

    try {

      const response = await axios.get(
          `${BASE_URL}:8083/recommendations`
      );

      setRecommendations(response.data);

    } catch(error) {

      console.log(error);

    }
  };

  return (

      <ScrollView style={styles.container}>

        <Text style={styles.title}>
          PulseBite
        </Text>

        <Text style={styles.section}>
          Orders
        </Text>

        {
          orders.map(order => (

              <View style={styles.card} key={order.orderId}>

                <Text>
                  User: {order.userName}
                </Text>

                <Text>
                  Tier: {order.tier}
                </Text>

                <Text>
                  Delivery Fee: ₹{order.deliveryFee}
                </Text>

                {
                    order.tier === 'premium' && (
                        <Text style={styles.premium}>
                          Premium User ⭐
                        </Text>
                    )
                }

              </View>

          ))
        }

        <Text style={styles.section}>
          Recommendations
        </Text>

        {
          recommendations.map(item => (

              <View style={styles.card} key={item.id}>

                <Text>
                  User: {item.userName}
                </Text>

                <Text>
                  Restaurant: {item.restaurant}
                </Text>

                <Text>
                  Boost Score: {item.boostScore}
                </Text>

                {
                    item.tier === 'premium' && (
                        <Text style={styles.premium}>
                          Priority Recommendations 🚀
                        </Text>
                    )
                }

              </View>

          ))
        }

      </ScrollView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    marginTop: 60,
    padding: 20
  },

  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 20
  },

  section: {
    fontSize: 22,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 10
  },

  card: {
    padding: 15,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    marginBottom: 10
  },

  premium: {
    marginTop: 10,
    color: 'green',
    fontWeight: 'bold'
  }

});