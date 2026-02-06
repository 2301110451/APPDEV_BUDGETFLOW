import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useState } from "react";
import { Alert, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth } from "../services/firebase";

function showAlert(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    if (!email || !password) return showAlert("Missing", "Enter email and password.");

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace("/dashboard");
    } catch (e: any) {
      console.log("LOGIN ERROR:", e);
      showAlert("Login failed", e?.message ?? "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>BudgetFlow</Text>
      <Text style={styles.sub}>Welcome back. Track your money.</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />

      <View style={styles.passWrap}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Password"
          secureTextEntry={!showPass}
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity style={styles.eye} onPress={() => setShowPass((v) => !v)}>
          <Ionicons name={showPass ? "eye-off" : "eye"} size={20} color="#475569" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={[styles.btn, loading && { opacity: 0.7 }]} onPress={onLogin} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Logging in..." : "Login"}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/signup")}>
        <Text style={styles.link}>No account yet? Create one</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f8fb", padding: 20, justifyContent: "center" },
  title: { fontSize: 34, fontWeight: "900", color: "#0f172a", textAlign: "center" },
  sub: { textAlign: "center", color: "#475569", marginTop: 6, marginBottom: 20 },
  input: { backgroundColor: "white", borderWidth: 1, borderColor: "#e2e8f0", borderRadius: 12, padding: 14, marginBottom: 12 },
  passWrap: { position: "relative", marginBottom: 12 },
  eye: { position: "absolute", right: 10, top: 8, height: 44, width: 44, alignItems: "center", justifyContent: "center" },
  btn: { backgroundColor: "#2563eb", padding: 14, borderRadius: 12, alignItems: "center" },
  btnText: { color: "white", fontWeight: "800" },
  link: { marginTop: 14, textAlign: "center", color: "#2563eb", fontWeight: "700" },
});
