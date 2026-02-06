import { StyleSheet, Text, View } from "react-native";

export default function Profile() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <Text style={styles.sub}>We will add photo upload and update info next.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f8fb", padding: 20, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, fontWeight: "900", color: "#0f172a", marginBottom: 8 },
  sub: { color: "#475569" },
});
