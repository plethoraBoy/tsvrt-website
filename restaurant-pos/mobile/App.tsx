import { useState, useEffect } from "react";
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";

const API = "http://localhost:4000/api";

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("cashier@pos.com");
  const [password, setPassword] = useState("password123");
  const [items, setItems] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);

  const login = async () => {
    try {
      const res = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (data.accessToken) { setToken(data.accessToken); setUser(data.user); loadMenu(data.accessToken); }
      else Alert.alert("Login failed");
    } catch (e) { Alert.alert("Error", String(e)); }
  };

  const loadMenu = async (t: string) => {
    const res = await fetch(`${API}/menu-items`, { headers: { Authorization: `Bearer ${t}` } });
    const data = await res.json();
    setItems(data);
  };

  const add = (mi: any) => setCart((c) => [...c, { menuItemId: mi.id, name: mi.name, quantity: 1, unitPrice: mi.price }]);

  const placeOrder = async () => {
    const res = await fetch(`${API}/orders`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ branchId: user?.branchId, type: "COUNTER", items: cart.map((c) => ({ menuItemId: c.menuItemId, quantity: c.quantity })) }),
    });
    const data = await res.json();
    Alert.alert("Order", data.orderNumber || "Failed");
    setCart([]);
  };

  if (!token) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Restaurant POS Mobile</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Email" />
        <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
        <TouchableOpacity style={styles.btn} onPress={login}><Text style={styles.btnText}>Login</Text></TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Menu</Text>
      <FlatList data={items} keyExtractor={(i) => i.id} renderItem={({ item }) => (
        <TouchableOpacity style={styles.item} onPress={() => add(item)}>
          <Text>{item.name}</Text>
          <Text>₹{item.price}</Text>
        </TouchableOpacity>
      )} />
      <Text style={styles.title}>Cart ({cart.length})</Text>
      <TouchableOpacity style={styles.btn} onPress={placeOrder}><Text style={styles.btnText}>Place Order</Text></TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, marginTop: 40 },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "#ccc", padding: 10, marginBottom: 8, borderRadius: 8 },
  btn: { backgroundColor: "#f97316", padding: 12, borderRadius: 8, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "bold" },
  item: { flexDirection: "row", justifyContent: "space-between", padding: 12, borderBottomWidth: 1, borderColor: "#eee" },
});