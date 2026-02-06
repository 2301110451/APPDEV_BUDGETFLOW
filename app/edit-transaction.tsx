// app/edit-transaction.tsx

import { router, useLocalSearchParams } from "expo-router";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth, db } from "../services/firebase";

type TxType = "income" | "expense";

export default function EditTransaction() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [type, setType] = useState<TxType>("expense");

  useEffect(() => {
    const run = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          router.replace("/login");
          return;
        }
        if (!id) {
          Alert.alert("Missing transaction id");
          router.back();
          return;
        }

        const ref = doc(db, "users", user.uid, "transactions", String(id));
        const snap = await getDoc(ref);

        if (!snap.exists()) {
          Alert.alert("Not found", "Transaction does not exist.");
          router.back();
          return;
        }

        const data = snap.data() as any;
        setAmount(String(Number(data.amount || 0)));
        setNote(String(data.note || ""));
        setType((data.type as TxType) || "expense");
      } catch (e: any) {
        Alert.alert("Load failed", e.message);
      } finally {
        setLoading(false);
      }
    };

    run();
  }, [id]);

  const save = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      if (!id) return Alert.alert("Missing transaction id");
      if (!amount) return Alert.alert("Enter amount");

      const ref = doc(db, "users", user.uid, "transactions", String(id));

      await updateDoc(ref, {
        amount: Number(amount),
        note,
        type,
        updatedAt: serverTimestamp(),
      });

      Alert.alert("Saved");
      router.back();
    } catch (e: any) {
      Alert.alert("Save failed", e.message);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Edit Transaction</Text>

      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.typeBtn, type === "income" && styles.active]}
          onPress={() => setType("income")}
        >
          <Text style={styles.typeText}>Income</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.typeBtn, type === "expense" && styles.active]}
          onPress={() => setType("expense")}
        >
          <Text style={styles.typeText}>Expense</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        placeholder="Amount"
        keyboardType="numeric"
        style={styles.input}
        value={amount}
        onChangeText={setAmount}
      />

      <TextInput
        placeholder="Note (optional)"
        style={styles.input}
        value={note}
        onChangeText={setNote}
      />

      <TouchableOpacity style={styles.saveBtn} onPress={save}>
        <Text style={styles.saveText}>Save Changes</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
        <Text style={styles.cancelText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f8fb", padding: 20 },
  title: { fontSize: 22, fontWeight: "900", marginBottom: 20, color: "#0f172a" },

  row: { flexDirection: "row", marginBottom: 14 },
  typeBtn: {
    flex: 1,
    backgroundColor: "#e2e8f0",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginRight: 10,
  },
  active: { backgroundColor: "#60a5fa" },
  typeText: { fontWeight: "800", color: "#0f172a" },

  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },

  saveBtn: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  saveText: { color: "white", fontWeight: "900" },

  cancelBtn: {
    backgroundColor: "white",
    padding: 16,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cancelText: { color: "#0f172a", fontWeight: "900" },
});
