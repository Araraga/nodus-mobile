import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Keyboard,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { BlurView } from "expo-blur";
import { Ionicons, Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Path, Defs, LinearGradient, Stop } from "react-native-svg";

const { width } = Dimensions.get("window");
const API_BASE = "http://38.103.170.74:5000/api";

const INITIAL_MOUNTAINS = [
  {
    id: "prau",
    name: "Gunung Prau",
    active_nodus: 1,
    weather: "Cerah Berawan",
    temperature: "14°C",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1000",
    lat: -7.1968,
    lng: 109.9325,
    elevation: 2565,
  },
  {
    id: "rinjani",
    name: "Gunung Rinjani",
    active_nodus: 0,
    weather: "Cerah",
    temperature: "22°C",
    image: "https://images.unsplash.com/photo-1570789210967-2cac24afeb00?q=80&w=1000",
    lat: -8.4113,
    lng: 116.4573,
    elevation: 3726,
  },
  {
    id: "merbabu",
    name: "Gunung Merbabu",
    active_nodus: 0,
    weather: "Cerah",
    temperature: "24°C",
    image: "https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?q=80&w=1000",
    lat: -7.4521,
    lng: 110.4398,
    elevation: 3145,
  },
  {
    id: "semeru",
    name: "Gunung Semeru",
    active_nodus: 0,
    weather: "Cerah",
    temperature: "28°C",
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=1000",
    lat: -8.108,
    lng: 112.922,
    elevation: 3676,
  },
];

export default function HomeScreen({ navigation }) {
  const [mountains, setMountains] = useState(INITIAL_MOUNTAINS);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRange, setSelectedRange] = useState("60 Hari");
  const [showRangeDropdown, setShowRangeDropdown] = useState(false);
  const [showNewsModal, setShowNewsModal] = useState(false);

  const keyboardHeight = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      Animated.timing(keyboardHeight, {
        toValue: e.endCoordinates.height,
        duration: Platform.OS === "ios" ? e.duration : 220,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      Animated.timing(keyboardHeight, {
        toValue: 0,
        duration: Platform.OS === "ios" ? e.duration : 220,
        easing: Easing.out(Easing.ease),
        useNativeDriver: false,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardHeight]);

  const fetchMountains = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/mountains`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data) && json.data.length > 0) {
        const merged = json.data.map((m) => {
          const fallback = INITIAL_MOUNTAINS.find((im) => im.id === m.id) || {};
          return {
            id: m.id,
            name: m.name,
            active_nodus:
              m.active_nodus !== undefined && m.active_nodus !== null
                ? Number(m.active_nodus)
                : (fallback.active_nodus ?? 0),
            weather: m.weather || fallback.weather || "Cerah",
            temperature: m.temperature || fallback.temperature || "20°C",
            image: m.image_url || fallback.image,
            lat: parseFloat(m.lat) || fallback.lat,
            lng: parseFloat(m.lng) || fallback.lng,
            elevation: m.elevation || fallback.elevation,
          };
        });
        setMountains(merged);
      }
    } catch (err) {
      console.log("Gagal load gunung:", err.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMountains();
    }, [fetchMountains])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMountains();
    setRefreshing(false);
  };

  const filteredMountains = mountains.filter((m) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const chartW = width - 82;
  const chartH = 86;

  const p0 = `0,${chartH * 0.72}`;
  const p1 = `${chartW * 0.20},${chartH * 0.38}`;
  const p2 = `${chartW * 0.32},${chartH * 0.50}`;
  const p3 = `${chartW * 0.40},${chartH * 0.42}`;
  const p4 = `${chartW * 0.50},${chartH * 0.52}`;
  const p5 = `${chartW * 0.65},${chartH * 0.20}`;
  const p6 = `${chartW * 0.78},${chartH * 0.50}`;
  const p7 = `${chartW * 0.88},${chartH * 0.44}`;
  const p8 = `${chartW},${chartH * 0.26}`;

  const linePath = `M ${p0} L ${p1} L ${p2} L ${p3} L ${p4} L ${p5} L ${p6} L ${p7} L ${p8}`;
  const areaPath = `${linePath} L ${chartW},${chartH} L 0,${chartH} Z`;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Header NODUS */}
      <View style={styles.header}>
        <Text style={styles.logoText}>NODUS</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        onScrollBeginDrag={() => Keyboard.dismiss()}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF6B00"
            colors={["#FF6B00"]}
          />
        }
      >
        {/* Card 1: TREND PENDAKI */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>TREND PENDAKI</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.dropdownBtn}
              onPress={() => setShowRangeDropdown(!showRangeDropdown)}
            >
              <Text style={styles.dropdownText}>{selectedRange}</Text>
              <Feather name="chevron-down" size={13} color="#CBD5E1" />
            </TouchableOpacity>
          </View>

          {showRangeDropdown && (
            <View style={styles.dropdownMenu}>
              {["7 Hari", "30 Hari", "60 Hari", "1 Tahun"].map((r) => (
                <TouchableOpacity
                  key={r}
                  style={styles.dropdownMenuItem}
                  onPress={() => {
                    setSelectedRange(r);
                    setShowRangeDropdown(false);
                  }}
                >
                  <Text
                    style={[
                      styles.dropdownMenuText,
                      selectedRange === r && { color: "#FF6B00", fontFamily: "Geist_700Bold" },
                    ]}
                  >
                    {r}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.chartBody}>
            <View style={styles.yAxis}>
              <Text style={styles.yLabel}>40k</Text>
              <Text style={styles.yLabel}>30k</Text>
              <Text style={styles.yLabel}>20k</Text>
              <Text style={styles.yLabel}>10k</Text>
              <Text style={styles.yLabel}>0k</Text>
            </View>

            <View style={styles.svgContainer}>
              <Svg width={chartW} height={chartH}>
                <Defs>
                  <LinearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor="#FF6B00" stopOpacity="0.30" />
                    <Stop offset="100%" stopColor="#FF6B00" stopOpacity="0.0" />
                  </LinearGradient>
                </Defs>

                {/* Subtle horizontal grid lines */}
                <Path
                  d={`M 0,${chartH * 0.05} H ${chartW} M 0,${chartH * 0.28} H ${chartW} M 0,${chartH * 0.51} H ${chartW} M 0,${chartH * 0.74} H ${chartW} M 0,${chartH * 0.96} H ${chartW}`}
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeWidth="1"
                />

                {/* Area under line */}
                <Path d={areaPath} fill="url(#chartFill)" />

                {/* Main curve line */}
                <Path
                  d={linePath}
                  fill="none"
                  stroke="#FF6B00"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </View>
          </View>
        </View>

        {/* Card 2: Orange News Banner */}
        <TouchableOpacity
          activeOpacity={0.88}
          style={styles.newsBanner}
          onPress={() => setShowNewsModal(true)}
        >
          <View style={styles.newsContent}>
            <Text style={styles.newsTitle}>JANGAN LEWATKAN BERITA</Text>
            <Text style={styles.newsSubtitle}>
              Selalu Pantau Berita Terkini Seputar Gunung Dan Pendakian
            </Text>
          </View>
          <View style={styles.newsArrowBtn}>
            <Feather name="arrow-right" size={17} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* Section Header: Ekspedisi Aktif */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ekspedisi Aktif</Text>
          <TouchableOpacity activeOpacity={0.7} style={styles.filterBtn}>
            <Svg width={18} height={14} viewBox="0 0 18 14" fill="none">
              <Path d="M1 2H17" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
              <Path d="M4 7H14" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
              <Path d="M7 12H11" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
            </Svg>
          </TouchableOpacity>
        </View>

        {/* Mountains List */}
        <View style={styles.mountainList}>
          {filteredMountains.map((m) => (
            <TouchableOpacity
              key={m.id}
              activeOpacity={0.88}
              style={styles.mountainCard}
              onPress={() => navigation.navigate("MountainTrail", { mountain: m })}
            >
              <Image source={{ uri: m.image }} style={styles.mountainBg} />
              <View style={styles.mountainDarkFade} />

              <View style={styles.mountainInfo}>
                <Text style={styles.mountainName}>{m.name}</Text>
                <View style={styles.badgesRow}>
                  {/* Active Nodes Badge */}
                  <View style={styles.badge}>
                    <MaterialCommunityIcons name="broadcast" size={13} color="#10B981" />
                    <Text style={styles.badgeText}>{m.active_nodus} Nodus Aktif</Text>
                  </View>

                  {/* Weather Badge */}
                  <View style={styles.badge}>
                    <Ionicons name="partly-sunny" size={13} color="#FBBF24" />
                    <Text style={styles.badgeText}>{m.weather}</Text>
                  </View>

                  {/* Temperature Badge */}
                  <View style={styles.badge}>
                    <MaterialCommunityIcons name="thermometer" size={13} color="#34D399" />
                    <Text style={styles.badgeText}>{m.temperature}</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Floating Bottom Search Pill */}
      <Animated.View
        style={[
          styles.floatingSearchContainer,
          {
            bottom: Animated.add(26, keyboardHeight),
          },
        ]}
      >
        <BlurView intensity={50} tint="dark" style={styles.searchPill}>
          <TextInput
            placeholder="Cari Gunung"
            placeholderTextColor="#CBD5E1"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity
            onPress={() => {
              setSearchQuery("");
              Keyboard.dismiss();
            }}
            style={styles.searchIconBtn}
          >
            {searchQuery.length > 0 ? (
              <Feather name="x" size={18} color="#CBD5E1" />
            ) : (
              <Feather name="search" size={18} color="#CBD5E1" />
            )}
          </TouchableOpacity>
        </BlurView>
      </Animated.View>

      {/* News Modal */}
      <Modal visible={showNewsModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <BlurView intensity={85} tint="dark" style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Warta & Info Pendakian</Text>
              <TouchableOpacity onPress={() => setShowNewsModal(false)}>
                <Feather name="x" size={20} color="#FFF" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              <View style={styles.newsItem}>
                <Text style={styles.newsItemTag}>GUNUNG PRAU</Text>
                <Text style={styles.newsItemTitle}>Jalur Patakbanteng & Kalilem Beroperasi Normal</Text>
                <Text style={styles.newsItemDesc}>
                  Sensor LoRa NODUS aktif memantau pergerakan pendaki. PDR telemetri mencapai 70,09%.
                </Text>
              </View>
              <View style={styles.newsItem}>
                <Text style={styles.newsItemTag}>GUNUNG MERBABU</Text>
                <Text style={styles.newsItemTitle}>Pemasangan Gateway LoRa Suwanting Selesai</Text>
                <Text style={styles.newsItemDesc}>
                  Jaringan telemetri darurat kini mencakup area Pos 3 hingga Sabana 2 Triangulasi secara stabil.
                </Text>
              </View>
            </ScrollView>
          </BlurView>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#131714",
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 14,
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontFamily: "Geist_800ExtraBold",
    letterSpacing: 2.2,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 116,
  },
  chartCard: {
    backgroundColor: "rgba(28, 34, 29, 0.72)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    marginBottom: 14,
  },
  chartHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  chartTitle: {
    color: "#8E9E90",
    fontSize: 12,
    fontFamily: "Geist_700Bold",
    letterSpacing: 1.1,
  },
  dropdownBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  dropdownText: {
    color: "#CBD5E1",
    fontSize: 11.5,
    fontFamily: "Geist_500Medium",
  },
  dropdownMenu: {
    position: "absolute",
    right: 16,
    top: 46,
    zIndex: 99,
    backgroundColor: "#1A221C",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingVertical: 5,
    minWidth: 105,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  dropdownMenuItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dropdownMenuText: {
    color: "#94A3B8",
    fontSize: 12,
    fontFamily: "Geist_500Medium",
  },
  chartBody: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  yAxis: {
    width: 26,
    height: 86,
    justifyContent: "space-between",
    paddingBottom: 2,
  },
  yLabel: {
    color: "#5E6C60",
    fontSize: 9.5,
    fontFamily: "Geist_400Regular",
  },
  svgContainer: {
    flex: 1,
    overflow: "hidden",
  },
  newsBanner: {
    backgroundColor: "#FF5E00",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    shadowColor: "#FF5E00",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  newsContent: {
    flex: 1,
    paddingRight: 10,
  },
  newsTitle: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontFamily: "Geist_800ExtraBold",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  newsSubtitle: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontFamily: "Geist_400Regular",
    opacity: 0.92,
    lineHeight: 14.5,
  },
  newsArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontFamily: "Geist_700Bold",
  },
  filterBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  mountainList: {
    gap: 14,
  },
  mountainCard: {
    height: 128,
    borderRadius: 22,
    overflow: "hidden",
    position: "relative",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.09)",
  },
  mountainBg: {
    width: "100%",
    height: "100%",
    position: "absolute",
  },
  mountainDarkFade: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 15, 12, 0.32)",
  },
  mountainInfo: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 16,
    backgroundColor: "rgba(10, 15, 12, 0.42)",
  },
  mountainName: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Geist_700Bold",
    marginBottom: 8,
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4.5,
    backgroundColor: "rgba(16, 22, 18, 0.52)",
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  badgeText: {
    color: "#F1F5F9",
    fontSize: 11.5,
    fontFamily: "Geist_500Medium",
  },
  floatingSearchContainer: {
    position: "absolute",
    bottom: 26,
    left: 20,
    right: 20,
    borderRadius: 28,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
    elevation: 8,
  },
  searchPill: {
    borderRadius: 28,
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.18)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    height: 54,
    backgroundColor: "rgba(22, 30, 26, 0.72)",
  },
  searchInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14.5,
    fontFamily: "Geist_400Regular",
  },
  searchIconBtn: {
    padding: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(20, 26, 22, 0.92)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.08)",
  },
  modalTitle: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Geist_700Bold",
  },
  newsItem: {
    marginBottom: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
  },
  newsItemTag: {
    color: "#FF6B00",
    fontSize: 10.5,
    fontFamily: "Geist_700Bold",
    marginBottom: 3,
  },
  newsItemTitle: {
    color: "#FFF",
    fontSize: 13.5,
    fontFamily: "Geist_600SemiBold",
    marginBottom: 4,
  },
  newsItemDesc: {
    color: "#94A3B8",
    fontSize: 11.5,
    fontFamily: "Geist_400Regular",
    lineHeight: 16,
  },
});
