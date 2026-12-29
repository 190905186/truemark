import AsyncStorage from "@react-native-async-storage/async-storage";
import { CameraView, useCameraPermissions } from "expo-camera";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { parseScanPayload, verifySerial, type VerificationResult } from "./src/api";

type Screen = "home" | "scan" | "result" | "history" | "settings";
type HistoryItem = { serial: string; verdict: string; at: string };

const DEFAULT_API = "http://192.168.29.112:3000";

export default function App() {
  return (
    <SafeAreaProvider>
      <TrueMarkApp />
    </SafeAreaProvider>
  );
}

function TrueMarkApp() {
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<Screen>("home");
  const [apiUrl, setApiUrl] = useState(DEFAULT_API);
  const [serial, setSerial] = useState("TM-NL-1001");
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet(["truemark.api", "truemark.history"]).then((entries) => {
      const storedApi = entries[0][1];
      const storedHistory = entries[1][1];
      if (storedApi && !/localhost|127\.0\.0\.1/.test(storedApi)) setApiUrl(storedApi);
      if (storedHistory) setHistory(JSON.parse(storedHistory) as HistoryItem[]);
    });
  }, []);

  const verdictColor = useMemo(() => {
    if (!result) return "#d7b06a";
    if (result.verdict === "authentic") return "#3dbe7a";
    if (result.verdict === "recalled") return "#e0a14a";
    return "#e36b61";
  }, [result]);

  async function runVerify(raw: string) {
    const code = parseScanPayload(raw);
    if (!code) return;
    setLoading(true);
    setError("");
    try {
      const next = await verifySerial(apiUrl, code);
      setResult(next);
      const item = { serial: next.serial, verdict: next.verdict, at: new Date().toISOString() };
      const updated = [item, ...history].slice(0, 30);
      setHistory(updated);
      await AsyncStorage.setItem("truemark.history", JSON.stringify(updated));
      setScreen("result");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not reach the TrueMark API";
      setError(
        message.toLowerCase().includes("network") || message.toLowerCase().includes("connect")
          ? `Could not reach ${apiUrl}. Keep the phone on the same Wi-Fi as this laptop, then use that address in the API tab.`
          : message,
      );
    } finally {
      setLoading(false);
      setLocked(false);
    }
  }

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.kicker}>TRUEMARK</Text>
        <Text style={styles.title}>Scan. Verify. Trust the ledger.</Text>
      </View>
      <View style={styles.content}>

      {screen === "home" ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={styles.copy}>
            Point the camera at a product QR or barcode. TrueMark checks the serial against the blockchain ledger.
          </Text>
          <TextInput
            value={serial}
            onChangeText={setSerial}
            autoCapitalize="characters"
            placeholder="TM-NL-1001"
            placeholderTextColor="#8d8376"
            style={styles.input}
          />
          <Pressable style={styles.primary} onPress={() => runVerify(serial)}>
            <Text style={styles.primaryText}>Verify serial</Text>
          </Pressable>
          <Pressable
            style={styles.secondary}
            onPress={async () => {
              if (!permission?.granted) await requestPermission();
              setLocked(false);
              setScreen("scan");
            }}
          >
            <Text style={styles.secondaryText}>Open scanner</Text>
          </Pressable>
          <View style={styles.samples}>
            {["TM-NL-1001", "TM-VX-2045", "FAKE-0000"].map((code) => (
              <Pressable key={code} style={styles.chip} onPress={() => runVerify(code)}>
                <Text style={styles.chipText}>{code}</Text>
              </Pressable>
            ))}
          </View>
          {loading ? <ActivityIndicator color="#d7b06a" /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      ) : null}

      {screen === "scan" ? (
        <View style={styles.scanWrap}>
          {permission?.granted ? (
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr", "ean13", "ean8", "code128", "code39"] }}
              onBarcodeScanned={
                locked
                  ? undefined
                  : ({ data }) => {
                      setLocked(true);
                      runVerify(data);
                    }
              }
            />
          ) : (
            <View style={styles.permission}>
              <Text style={styles.copy}>Camera permission is required to scan codes.</Text>
              <Pressable style={styles.primary} onPress={requestPermission}>
                <Text style={styles.primaryText}>Grant permission</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}

      {screen === "result" && result ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <Text style={[styles.verdict, { color: verdictColor }]}>{result.verdict.toUpperCase()}</Text>
          <Text style={styles.serial}>{result.serial}</Text>
          <Text style={styles.copy}>{result.reason}</Text>
          {result.metadata ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{result.metadata.name}</Text>
              <Text style={styles.cardCopy}>
                {result.metadata.brand} · batch {result.metadata.batch}
              </Text>
              <Text style={styles.cardCopy}>{result.metadata.description}</Text>
            </View>
          ) : null}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Journey</Text>
            {result.history.length === 0 ? (
              <Text style={styles.cardCopy}>No ledger events for this serial.</Text>
            ) : (
              result.history.map((event, index) => (
                <Text key={`${event.blockNumber}-${index}`} style={styles.cardCopy}>
                  {event.kind} · {event.location || "n/a"} · block {event.blockNumber}
                </Text>
              ))
            )}
          </View>
        </ScrollView>
      ) : null}

      {screen === "history" ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          {history.length === 0 ? <Text style={styles.copy}>No scans yet.</Text> : null}
          {history.map((item) => (
            <Pressable key={item.at} style={styles.card} onPress={() => runVerify(item.serial)}>
              <Text style={styles.cardTitle}>{item.serial}</Text>
              <Text style={styles.cardCopy}>
                {item.verdict} · {new Date(item.at).toLocaleString()}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {screen === "settings" ? (
        <View style={styles.body}>
          <Text style={styles.copy}>
            Phone and laptop must be on the same Wi-Fi. 5 GHz and 2.4 GHz are fine when they are the same router. Use this computer's address, not localhost.
          </Text>
          <TextInput
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            style={styles.input}
          />
          <Pressable
            style={styles.primary}
            onPress={async () => {
              await AsyncStorage.setItem("truemark.api", apiUrl);
              setScreen("home");
            }}
          >
            <Text style={styles.primaryText}>Save API URL</Text>
          </Pressable>
        </View>
      ) : null}
      </View>

      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {(
          [
            ["home", "Verify"],
            ["scan", "Scan"],
            ["history", "History"],
            ["settings", "API"],
          ] as Array<[Screen, string]>
        ).map(([id, label]) => (
          <Pressable key={id} onPress={() => setScreen(id)} style={styles.tab}>
            <Text style={[styles.tabText, screen === id ? styles.tabActive : null]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#120f0c" },
  content: { flex: 1 },
  scroll: { flex: 1 },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  kicker: { color: "#d7b06a", letterSpacing: 3, fontSize: 12 },
  title: { color: "#f3ecdf", fontSize: 26, fontWeight: "700", marginTop: 6 },
  body: { padding: 20, gap: 12, paddingBottom: 28 },
  copy: { color: "#cbbfae", lineHeight: 22 },
  input: {
    backgroundColor: "#1d1914",
    color: "#f3ecdf",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#3a3228",
  },
  primary: { backgroundColor: "#b6843d", borderRadius: 14, padding: 14, alignItems: "center" },
  primaryText: { color: "#16130f", fontWeight: "700" },
  secondary: {
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#b6843d",
  },
  secondaryText: { color: "#d7b06a", fontWeight: "700" },
  samples: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderColor: "#3a3228", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { color: "#f3ecdf" },
  error: { color: "#e36b61" },
  scanWrap: { flex: 1, margin: 16, borderRadius: 20, overflow: "hidden" },
  camera: { flex: 1 },
  permission: { flex: 1, justifyContent: "center", padding: 20, gap: 12 },
  verdict: { fontSize: 18, letterSpacing: 2, fontWeight: "700" },
  serial: { color: "#f3ecdf", fontSize: 28, fontWeight: "700" },
  card: { backgroundColor: "#1d1914", borderRadius: 16, padding: 14, gap: 6 },
  cardTitle: { color: "#f3ecdf", fontSize: 18, fontWeight: "700" },
  cardCopy: { color: "#cbbfae", lineHeight: 20 },
  tabs: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#2a241c",
    paddingTop: 12,
    backgroundColor: "#120f0c",
  },
  tab: { flex: 1, alignItems: "center", minHeight: 44, justifyContent: "center" },
  tabText: { color: "#8d8376" },
  tabActive: { color: "#d7b06a", fontWeight: "700" },
});
