import { BlurView } from "expo-blur";
import { Client } from "paho-mqtt";
import { useEffect, useState } from "react";
import {
  Dimensions,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import DataCard from "../components/DataCard";

if (!global.localStorage) {
  global.localStorage = {
    getItem: () => null,
    setItem: () => null,
    removeItem: () => null,
  };
}

const { width, height } = Dimensions.get("window");

const DashboardScreen = ({ route, navigation }) => {
  const { deviceId } = route.params;
  const [showPath, setShowPath] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState("Menghubungkan...");

  const [deviceData, setDeviceData] = useState({
    id: deviceId,
    lat: -7.4245, // Koordinat standar awal
    lng: 109.2302,
    alt: 0,
  });

  const [pathCoordinates, setPathCoordinates] = useState([]);

  useEffect(() => {
    // 1. Fetch posisi terakhir dan riwayat jejak dari Database Backend
    const BACKEND_API = "http://38.103.170.74:5000";
    
    fetch(`${BACKEND_API}/api/tracking/${deviceId}`)
      .then((res) => res.json())
      .then((resJson) => {
        if (resJson && resJson.success && resJson.data) {
          setDeviceData({
            id: resJson.data.device_id,
            lat: parseFloat(resJson.data.last_lat),
            lng: parseFloat(resJson.data.last_lng),
            alt: parseFloat(resJson.data.last_alt || 0),
          });
        }
      })
      .catch((err) => console.log("[API] Gagal memuat posisi awal dari DB:", err.message));

    fetch(`${BACKEND_API}/api/tracking/${deviceId}/history?limit=100`)
      .then((res) => res.json())
      .then((resJson) => {
        if (resJson && resJson.success && Array.isArray(resJson.data)) {
          const coords = resJson.data.map((item) => ({
            latitude: parseFloat(item.latitude),
            longitude: parseFloat(item.longitude),
          }));
          if (coords.length > 0) {
            setPathCoordinates(coords);
          }
        }
      })
      .catch((err) => console.log("[API] Gagal memuat riwayat jejak dari DB:", err.message));

    // 2. Koneksi MQTT WebSocket Real-time
    const clientId =
      "Nodus_App_Client_" + Math.random().toString(16).substring(2, 10);
    const mqttClient = new Client(
      "b639948b5012452ea0da4f2c97fd31f9.s1.eu.hivemq.cloud",
      8884,
      "/mqtt",
      clientId,
    );

    mqttClient.onConnectionLost = (responseObject) => {
      if (responseObject.errorCode !== 0) {
        setConnectionStatus("Terputus");
      }
    };

    mqttClient.onMessageArrived = (message) => {
      try {
        const payload = JSON.parse(message.payloadString);

        setDeviceData({
          id: payload.id,
          lat: payload.lat,
          lng: payload.lng,
          alt: payload.alt,
        });

        if (payload.lat && payload.lng) {
          const newCoord = { latitude: payload.lat, longitude: payload.lng };
          setPathCoordinates((prev) => {
            const updatedPath = [...prev, newCoord];
            return updatedPath.length > 200
              ? updatedPath.slice(1)
              : updatedPath;
          });
        }
      } catch (e) {
        console.log("[GALAT] Kegagalan parsing data spasial:", e);
      }
    };

    const connectOptions = {
      useSSL: true,
      userName: "nodus",
      password: "nodus1234",
      onSuccess: () => {
        setConnectionStatus("Terhubung");
        // Berlangganan secara spesifik berdasarkan ID perangkat yang dimasukkan
        mqttClient.subscribe(`nodus/tracking/${deviceId}`);
      },
      onFailure: () => {
        setConnectionStatus("Gagal Terhubung");
      },
    };

    mqttClient.connect(connectOptions);

    return () => {
      if (mqttClient.isConnected()) {
        mqttClient.disconnect();
      }
    };
  }, [deviceId]);

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        mapType="satellite"
        region={{
          latitude: deviceData.lat,
          longitude: deviceData.lng,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }}
      >
        {showPath && pathCoordinates.length > 0 && (
          <Polyline
            coordinates={pathCoordinates}
            strokeColor="#FF7A00"
            strokeWidth={4}
          />
        )}
        <Marker
          coordinate={{ latitude: deviceData.lat, longitude: deviceData.lng }}
        />
      </MapView>

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <BlurView intensity={30} tint="dark" style={styles.backButtonGlass}>
          <Text style={styles.backButtonText}>← Kembali</Text>
        </BlurView>
      </TouchableOpacity>

      <View style={styles.sheetPosition}>
        <BlurView intensity={85} tint="dark" style={styles.panelGlass}>
          <View style={styles.accentBar} />

          <View style={styles.metaRow}>
            <Text style={styles.deviceTitle}>ID PELACAK: {deviceData.id}</Text>
            <Text style={styles.statusLabel}>{connectionStatus}</Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.cardWrapper}>
              <DataCard
                title="GARIS LINTANG"
                value={deviceData.lat.toFixed(6)}
              />
            </View>
            <View style={styles.cardWrapper}>
              <DataCard title="GARIS BUJUR" value={deviceData.lng.toFixed(6)} />
            </View>
            <View style={styles.fullCardWrapper}>
              <DataCard
                title="ELEVASI KETINGGIAN"
                value={`${deviceData.alt} MDPL`}
              />
            </View>
          </View>

          <View style={styles.controlRow}>
            <View>
              <Text style={styles.controlTitle}>Garis Jejak Jalur</Text>
              <Text style={styles.controlDesc}>
                Tampilkan rute sejarah pergerakan
              </Text>
            </View>
            <Switch
              trackColor={{ false: "#222", true: "#FF7A00" }}
              thumbColor="#FFF"
              onValueChange={() => setShowPath(!showPath)}
              value={showPath}
            />
          </View>
        </BlurView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  map: { width: width, height: height },
  backButton: {
    position: "absolute",
    top: 50,
    left: 20,
    borderRadius: 12,
    overflow: "hidden",
  },
  backButtonGlass: { paddingHorizontal: 16, paddingVertical: 10 },
  backButtonText: { color: "#FFF", fontWeight: "bold", fontSize: 14 },
  sheetPosition: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  panelGlass: { padding: 24, paddingTop: 12 },
  accentBar: {
    width: 36,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  deviceTitle: { color: "#FFF", fontSize: 20, fontWeight: "900" },
  statusLabel: {
    color: "#FF7A00",
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  cardWrapper: { width: "48%", marginBottom: 10 },
  fullCardWrapper: { width: "100%", marginBottom: 16 },
  controlRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  controlTitle: { color: "#FFF", fontSize: 13, fontWeight: "700" },
  controlDesc: { color: "#666", fontSize: 11, marginTop: 1 },
});

export default DashboardScreen;
