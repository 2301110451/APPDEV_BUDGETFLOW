// app/transactions.tsx

import { router } from "expo-router";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { auth, db } from "../services/firebase";

type TxType = "income" | "expense";

type Tx = {
  id: string;
  amount: number;
  type: TxType;
  note?: string;
  createdAt?: Timestamp;
};

function money(n: number) {
  return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export default function Transactions() {
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      router.replace("/login");
      return;
    }

    const q = query(
      collection(db, "users", user.uid, "transactions"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: Tx[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            amount: Number(data.amount || 0),
            type: data.type,
            note: data.note || "",
            createdAt: data.createdAt,
          };
        });
        setTxs(list);
      },
      (err) => Alert.alert("Firestore error", err.message)
    );

    return () => unsub();
  }, []);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const t of txs) {
      if (t.type === "income") income += t.amount;
      if (t.type === "expense") expense += t.amount;
    }
    return { income, expense, savings: income - expense };
  }, [txs]);

  const removeTx = async (id: string) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      await deleteDoc(doc(db, "users", user.uid, "transactions", id));
    } catch (e: any) {
      Alert.alert("Delete failed", e.message);
    }
  };

  const confirmDelete = (id: string) => {
    Alert.alert("Delete transaction?", "This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => removeTx(id) },
    ]);
  };

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.back}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Transactions</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.summaryBox}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Income</Text>
          <Text style={[styles.summaryValue, { color: "#22c55e" }]}>
            ₱ {money(totals.income)}
          </Text>
        </View>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Expense</Text>
          <Text style={[styles.summaryValue, { color: "#ef4444" }]}>
            ₱ {money(totals.expense)}
          </Text>
        </View>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Savings</Text>
          <Text style={styles.summaryValue}>₱ {money(totals.savings)}</Text>
        </View>
      </View>

      {txs.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No transactions yet</Text>
          <Text style={styles.emptySub}>Add an income or expense to see it here.</Text>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => router.push("/add-transaction")}
          >
            <Text style={styles.primaryText}>Add transaction</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {txs.map((t) => {
            const isIncome = t.type === "income";
            const dateText = t.createdAt ? t.createdAt.toDate().toLocaleString() : "Just now";

            return (
              <View key={t.id} style={styles.item}>
                <View style={styles.itemLeft}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: isIncome ? "#dcfce7" : "#fee2e2" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        { color: isIncome ? "#166534" : "#991b1b" },
                      ]}
                    >
                      {isIncome ? "INCOME" : "EXPENSE"}
                    </Text>
                  </View>

                  <Text style={styles.note} numberOfLines={1}>
                    {t.note?.trim() ? t.note : "No note"}
                  </Text>

                  <Text style={styles.date}>{dateText}</Text>
                </View>

                <View style={styles.itemRight}>
                  <Text style={[styles.amount, { color: isIncome ? "#22c55e" : "#ef4444" }]}>
                    {isIncome ? "+" : "-"}₱ {money(t.amount)}
                  </Text>

                  <TouchableOpacity onPress={() => confirmDelete(t.id)}>
                    <Text style={styles.delete}>  </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f6f8fb" },
  container: { padding: 20, paddingBottom: 40 },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  back: { color: "#2563eb", fontWeight: "800", width: 44 },
  title: { fontSize: 20, fontWeight: "900", color: "#0f172a" },

  summaryBox: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 14,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  summaryLabel: { color: "#475569", fontWeight: "800" },
  summaryValue: { color: "#0f172a", fontWeight: "900", fontSize: 16 },
  summaryDivider: { height: 1, backgroundColor: "#e2e8f0", marginVertical: 8 },

  empty: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  emptyTitle: { fontSize: 18, fontWeight: "900", color: "#0f172a", marginBottom: 6 },
  emptySub: { color: "#475569", marginBottom: 14 },

  primaryBtn: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  primaryText: { color: "white", fontWeight: "900" },

  item: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  itemLeft: { flex: 1 },
  itemRight: { alignItems: "flex-end", justifyContent: "space-between" },

  badge: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    marginBottom: 8,
  },
  badgeText: { fontWeight: "900", fontSize: 12 },

  note: { fontWeight: "900", color: "#0f172a" },
  date: { marginTop: 4, color: "#64748b", fontSize: 12 },

  amount: { fontWeight: "900", fontSize: 16 },
  delete: { marginTop: 8, color: "#ef4444", fontWeight: "900" },
});
