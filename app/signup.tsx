import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth, db } from "../services/firebase";

export default function Signup() {
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const onSignup = async () => {
    if (!firstName || !lastName || !email || !pass || !confirm) {
      return Alert.alert("Missing", "Please fill in all fields.");
    }
    if (pass.length < 6) return Alert.alert("Weak password", "Use at least 6 characters.");
    if (pass !== confirm) return Alert.alert("Mismatch", "Passwords do not match.");

    try {
      const res = await createUserWithEmailAndPassword(auth, email.trim(), pass);

      await updateProfile(res.user, {
        displayName: `${firstName.trim()} ${lastName.trim()}`,
      });

      await setDoc(doc(db, "users", res.user.uid), {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        photoURL: "",
        createdAt: serverTimestamp(),
      });

      router.replace("/dashboard");
    } catch (e: any) {
      Alert.alert("Signup failed", e.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Create your account</Text>

      <TextInput style={styles.input} placeholder="First name" value={firstName} onChangeText={setFirstName} />
      <TextInput style={styles.input} placeholder="Last name" value={lastName} onChangeText={setLastName} />
      <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" value={email} onChangeText={setEmail} />

      <View style={styles.passWrap}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Password"
          secureTextEntry={!showPass}
          value={pass}
          onChangeText={setPass}
        />
        <TouchableOpacity style={styles.eye} onPress={() => setShowPass((v) => !v)}>
          <Ionicons name={showPass ? "eye-off" : "eye"} size={20} color="#475569" />
        </TouchableOpacity>
      </View>

      <View style={styles.passWrap}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          placeholder="Confirm password"
          secureTextEntry={!showConfirm}
          value={confirm}
          onChangeText={setConfirm}
        />
        <TouchableOpacity style={styles.eye} onPress={() => setShowConfirm((v) => !v)}>
          <Ionicons name={showConfirm ? "eye-off" : "eye"} size={20} color="#475569" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.btn} onPress={onSignup}>
        <Text style={styles.btnText}>Create account</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.replace("/login")}>
        <Text style={styles.link}>Back to login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f6f8fb", padding: 20, justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "900", color: "#0f172a", textAlign: "center", marginBottom: 14 },
  input: {
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  passWrap: { position: "relative", marginBottom: 12 },
  eye: { position: "absolute", right: 10, top: 8, height: 44, width: 44, alignItems: "center", justifyContent: "center" },
  btn: { backgroundColor: "#2563eb", padding: 14, borderRadius: 12, alignItems: "center" },
  btnText: { color: "white", fontWeight: "800" },
  link: { marginTop: 14, textAlign: "center", color: "#2563eb", fontWeight: "700" },
});
