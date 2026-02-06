// app/dashboard.tsx

import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { collection, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";
import { useEffect, useMemo, useState } from "react";
import { Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LineChart } from "react-native-chart-kit";
import { auth, db } from "../services/firebase";

type TxType = "income" | "expense";

type Tx = {
  id: string;
  amount: number;
  type: TxType;
  createdAt?: Timestamp;
  note?: string;
};

const screenWidth = Dimensions.get("window").width;

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function addDays(d: Date, days: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + days);
  return x;
}

function money(n: number) {
  return Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

export default function Dashboard() {
  const [txs, setTxs] = useState<Tx[]>([]);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      router.replace("/login");
      return;
    }

    const q = query(collection(db, "users", user.uid, "transactions"), orderBy("createdAt", "desc"));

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

  const last7Days = useMemo(() => {
    const today = startOfDay(new Date());
    return Array.from({ length: 7 }).map((_, i) => addDays(today, -6 + i));
  }, []);

  const stats = useMemo(() => {
    let totalIncomeAll = 0;
    let totalExpenseAll = 0;

    for (const t of txs) {
      if (t.type === "income") totalIncomeAll += t.amount;
      if (t.type === "expense") totalExpenseAll += t.amount;
    }

    const balance = totalIncomeAll - totalExpenseAll;

    const incomePerDay = last7Days.map(() => 0);
    const expensePerDay = last7Days.map(() => 0);

    for (const t of txs) {
      if (!t.createdAt) continue;
      const dt = t.createdAt.toDate();
      last7Days.forEach((day, idx) => {
        if (isSameDay(dt, day)) {
          if (t.type === "income") incomePerDay[idx] += t.amount;
          if (t.type === "expense") expensePerDay[idx] += t.amount;
        }
      });
    }

    const savingsPerDay = incomePerDay.map((v, i) => v - expensePerDay[i]);
    const labels = last7Days.map((d) => `${d.getMonth() + 1}/${d.getDate()}`);

    const weeklyIncome = incomePerDay.reduce((a, b) => a + b, 0);
    const weeklyExpense = expensePerDay.reduce((a, b) => a + b, 0);
    const weeklySavings = weeklyIncome - weeklyExpense;

    const today = startOfDay(new Date());
    const todaySpend = txs
      .filter((t) => t.type === "expense" && t.createdAt && isSameDay(t.createdAt.toDate(), today))
      .reduce((a, b) => a + b.amount, 0);

    return {
      balance,
      labels,
      incomePerDay,
      expensePerDay,
      savingsPerDay,
      weeklyIncome,
      weeklyExpense,
      weeklySavings,
      todaySpend,
    };
  }, [txs, last7Days]);

  const logout = async () => {
    try {
      await signOut(auth);
      router.replace("/login");
    } catch (e: any) {
      Alert.alert("Logout failed", e.message);
    }
  };

  const chartConfig = {
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(15, 23, 42, ${opacity})`,
    propsForDots: { r: "4" },
  };

  const Card = ({ title, value, color }: { title: string; value: string; color: string }) => (
    <View style={styles.card}>
      <Text style={styles.cardLabel}>{title}</Text>
      <Text style={[styles.cardValue, { color }]}>{value}</Text>
    </View>
  );

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Dashboard</Text>
        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.balanceBox}>
        <Text style={styles.balanceLabel}>Current balance</Text>
        <Text style={styles.balanceValue}>₱ {money(stats.balance)}</Text>
        <Text style={styles.balanceHint}>Expenses automatically reduce this balance</Text>
      </View>

      <View style={styles.cardsRow}>
        <Card title="Spent today" value={`₱ ${money(stats.todaySpend)}`} color="#ef4444" />
        <Card title="Weekly savings" value={`₱ ${money(stats.weeklySavings)}`} color="#22c55e" />
      </View>

      <View style={styles.cardsRow}>
        <Card title="Weekly income" value={`₱ ${money(stats.weeklyIncome)}`} color="#22c55e" />
        <Card title="Weekly expense" value={`₱ ${money(stats.weeklyExpense)}`} color="#ef4444" />
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.sectionTitle}>Income this week</Text>
        <LineChart
          data={{ labels: stats.labels, datasets: [{ data: stats.incomePerDay }] }}
          width={screenWidth - 40}
          height={220}
          chartConfig={{ ...chartConfig, color: (o = 1) => `rgba(34, 197, 94, ${o})` }}
          bezier
          style={styles.chart}
        />
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.sectionTitle}>Expenses this week</Text>
        <LineChart
          data={{ labels: stats.labels, datasets: [{ data: stats.expensePerDay }] }}
          width={screenWidth - 40}
          height={220}
          chartConfig={{ ...chartConfig, color: (o = 1) => `rgba(239, 68, 68, ${o})` }}
          bezier
          style={styles.chart}
        />
      </View>

      <View style={styles.bigCard}>
        <Text style={styles.sectionTitle}>Savings this week</Text>
        <LineChart
          data={{ labels: stats.labels, datasets: [{ data: stats.savingsPerDay }] }}
          width={screenWidth - 40}
          height={220}
          chartConfig={chartConfig}
          bezier
          style={styles.chart}
        />
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push("/add-transaction")}>
        <Text style={styles.primaryText}>Add a transaction</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryBtn} onPress={() => router.push("/transactions")}>
        <Text style={styles.secondaryText}>View transactions</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f6f8fb" },
  container: { padding: 20, paddingBottom: 40 },

  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  title: { fontSize: 24, fontWeight: "900", color: "#0f172a" },
  logout: { color: "#ef4444", fontWeight: "700" },

  balanceBox: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 12,
  },
  balanceLabel: { color: "#475569", fontWeight: "700" },
  balanceValue: { marginTop: 6, fontSize: 28, fontWeight: "900", color: "#0f172a" },
  balanceHint: { marginTop: 6, color: "#64748b", fontWeight: "600", fontSize: 12 },

  cardsRow: { flexDirection: "row", gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  cardLabel: { color: "#475569", fontWeight: "700", marginBottom: 8 },
  cardValue: { fontSize: 18, fontWeight: "900" },

  bigCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    marginBottom: 14,
  },
  sectionTitle: { fontSize: 16, fontWeight: "900", color: "#0f172a", marginBottom: 10 },
  chart: { borderRadius: 12 },

  primaryBtn: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  primaryText: { color: "#fff", fontWeight: "800" },

  secondaryBtn: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 10,
  },
  secondaryText: { color: "#0f172a", fontWeight: "800" },
});
