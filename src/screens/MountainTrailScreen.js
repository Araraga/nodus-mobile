import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { BlurView } from "expo-blur";
import { Feather, FontAwesome5, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import Svg, { Path, Circle } from "react-native-svg";
import { MOUNTAIN_TRAILS } from "../data/mountain_trails";
import { PRAU_REAL_TRAIL } from "../data/prau_trail";

const { width, height } = Dimensions.get("window");
const API_BASE = "http://38.103.170.74:5000/api";

function formatTimestamp(isoStr) {
  if (!isoStr) return "--:-- WIB";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return String(isoStr);
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const seconds = String(d.getSeconds()).padStart(2, "0");
    return `${day} ${month} ${year}, ${hours}:${minutes}:${seconds} WIB`;
  } catch (e) {
    return String(isoStr);
  }
}

function formatShortTime(isoStr) {
  if (!isoStr) return "--:--";
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return "";
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const day = d.getDate();
    const month = months[d.getMonth()];
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day} ${month} ${hours}:${minutes}`;
  } catch (e) {
    return "";
  }
}

function SignalTransmitterBeacon() {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((f) => (f + 1) % 36);
    }, 50);
    return () => clearInterval(timer);
  }, []);

  const phase1 = frame / 36;
  const phase2 = ((frame + 18) % 36) / 36;

  // Concentric signal transmitter waves expanding from 18px to 44px
  const size1 = 18 + phase1 * 26;
  const opacity1 = (1 - phase1) * 0.45;

  const size2 = 18 + phase2 * 26;
  const opacity2 = (1 - phase2) * 0.45;

  return (
    <View style={styles.nodusBeaconContainer}>
      {/* Wave 1: Low-opacity minimal signal transmitter wave */}
      <View
        style={[
          styles.nodusSignalWave,
          {
            width: size1,
            height: size1,
            borderRadius: size1 / 2,
            opacity: opacity1,
          },
        ]}
      />

      {/* Wave 2: Staggered second signal transmitter wave */}
      <View
        style={[
          styles.nodusSignalWave,
          {
            width: size2,
            height: size2,
            borderRadius: size2 / 2,
            opacity: opacity2,
          },
        ]}
      />

      {/* Static soft outer ring */}
      <View style={styles.nodusBeaconOuter} />

      {/* Core device beacon */}
      <View style={styles.nodusBeaconRing}>
        <View style={styles.nodusBeaconCore} />
      </View>
    </View>
  );
}

function TimelineSlider({
  points,
  currentIndex,
  onChangeIndex,
  onScrubbingChange,
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const trackRef = useRef(null);
  const trackPageX = useRef(0);
  const count = points.length;
  const activePoint = points[currentIndex] || {};
  const startPoint = points[0] || {};
  const endPoint = points[count - 1] || {};

  const handleTouch = useCallback(
    (evt) => {
      if (trackWidth > 0 && count > 1) {
        let touchX = evt.nativeEvent.locationX;
        if (trackPageX.current > 0 && evt.nativeEvent.pageX !== undefined) {
          touchX = evt.nativeEvent.pageX - trackPageX.current;
        }
        const ratio = Math.max(0, Math.min(1, touchX / trackWidth));
        const newIdx = Math.round(ratio * (count - 1));
        onChangeIndex(newIdx);
      }
    },
    [trackWidth, count, onChangeIndex]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (evt) => {
          onScrubbingChange?.(true);
          if (trackRef.current && trackRef.current.measure) {
            trackRef.current.measure((x, y, width, height, pageX) => {
              if (pageX !== undefined) trackPageX.current = pageX;
            });
          }
          handleTouch(evt);
        },
        onPanResponderMove: (evt) => {
          onScrubbingChange?.(true);
          handleTouch(evt);
        },
        onPanResponderRelease: () => {
          onScrubbingChange?.(false);
        },
        onPanResponderTerminate: () => {
          onScrubbingChange?.(false);
        },
      }),
    [handleTouch, onScrubbingChange]
  );

  const progressRatio = count > 1 ? currentIndex / (count - 1) : 1;
  const thumbLeft = trackWidth > 0 ? progressRatio * (trackWidth - 18) : 0;

  return (
    <View style={styles.timelineContainer}>
      {/* Header Info without step count pill */}
      <View style={styles.timelineHeaderRow}>
        <View style={styles.timelineTitleGroup}>
          <Feather name="clock" size={14} color="#FF7A00" />
          <Text style={styles.timelineTitle}>Riwayat Pendakian</Text>
        </View>
      </View>

      {/* Prominent Timestamp Badge */}
      <View style={styles.timestampCard}>
        <Feather name="map-pin" size={13} color="#FF7A00" style={{ marginRight: 6 }} />
        <Text style={styles.timestampText}>
          {formatTimestamp(activePoint.timestamp || activePoint.created_at)}
        </Text>
      </View>

      {/* Interactive Slider Bar */}
      <View
        ref={trackRef}
        style={styles.sliderTouchArea}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          setTrackWidth(w);
          if (trackRef.current && trackRef.current.measure) {
            trackRef.current.measure((x, y, width, height, pageX) => {
              if (pageX !== undefined) trackPageX.current = pageX;
            });
          }
        }}
        {...panResponder.panHandlers}
      >
        <View style={styles.sliderTrackBg}>
          <View
            style={[
              styles.sliderTrackFill,
              { width: `${progressRatio * 100}%` },
            ]}
          />
        </View>
        <View
          style={[
            styles.sliderThumb,
            { transform: [{ translateX: thumbLeft }] },
          ]}
        />
      </View>

      {/* Range Footer with start time on left and end time on right */}
      <View style={styles.timelineFooterRow}>
        <Text style={styles.timelineBoundText}>
          {formatShortTime(startPoint.timestamp || startPoint.created_at)}
        </Text>
        <Text style={styles.timelineBoundText}>
          {formatShortTime(endPoint.timestamp || endPoint.created_at)}
        </Text>
      </View>
    </View>
  );
}

export default function MountainTrailScreen({ route, navigation }) {
  const { mountain } = route.params || {
    mountain: {
      id: "prau",
      name: "Gunung Prau",
      elevation: 2565,
      lat: -7.1968,
      lng: 109.9325,
    },
  };

  const isPrau = mountain?.id === "prau";

  const mapRef = useRef(null);
  const isMarkerPressed = useRef(false);

  // Authentically mapped hiking trails from all basecamps
  const mountainTrailsData = MOUNTAIN_TRAILS[mountain?.id] || null;
  const basecampTrails = mountainTrailsData ? mountainTrailsData.trails : [];

  // Initial nodes: Prau has real device C9BF19, other mountains start empty (until loaded from DB)
  const [nodes, setNodes] = useState(() => {
    if (isPrau) {
      return [
        {
          id: "C9BF19",
          code: "C9BF19",
          name: "NODUS Prau Tracker",
          latitude: -7.20803,
          longitude: 109.92485,
          altitude: 2156,
          battery: 92,
          status: "Aktif",
          isTarget: true,
          activeOrder: 0,
        },
      ];
    }
    return [];
  });

  const [selectedNode, setSelectedNode] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // History points for selected device
  const [historyPoints, setHistoryPoints] = useState([]);
  const [sliderIndex, setSliderIndex] = useState(0);
  const [visibleTrailCount, setVisibleTrailCount] = useState(0);
  const [isUserScrubbing, setIsUserScrubbing] = useState(false);
  const drawTimerRef = useRef(null);
  const isScrubbingRef = useRef(false);

  const sheetAnim = useRef(new Animated.Value(500)).current;

  // Disable swipe-to-back gesture on this screen so timeline dragging never accidentally pops screen
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false });
    return () => {
      if (drawTimerRef.current) clearInterval(drawTimerRef.current);
    };
  }, [navigation]);

  // Progressive drawing animation: draws only the trail line smoothly over 2.0s without telemetry recap
  const animateTrailCreation = useCallback((points) => {
    if (drawTimerRef.current) {
      clearInterval(drawTimerRef.current);
      drawTimerRef.current = null;
    }
    const total = points.length;
    if (total <= 1) {
      setVisibleTrailCount(total);
      return;
    }

    setVisibleTrailCount(1);

    // 2.0s duration (2000ms), 25ms interval = ~80 steps
    const durationMs = 2000;
    const intervalMs = 25;
    const totalSteps = Math.round(durationMs / intervalMs);
    const stepSize = Math.max(1, Math.ceil(total / totalSteps));

    let current = 1;
    drawTimerRef.current = setInterval(() => {
      current += stepSize;
      if (current >= total) {
        current = total;
        setVisibleTrailCount(total);
        if (drawTimerRef.current) {
          clearInterval(drawTimerRef.current);
          drawTimerRef.current = null;
        }
      } else {
        setVisibleTrailCount(current);
      }
    }, intervalMs);
  }, []);

  const initialRegion = {
    latitude: isPrau ? -7.2078 : (mountain.lat || -7.4521),
    longitude: isPrau ? 109.9235 : (mountain.lng || 110.4398),
    latitudeDelta: isPrau ? 0.032 : 0.055,
    longitudeDelta: isPrau ? 0.032 : 0.055,
  };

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

  // Load real devices dynamically from backend PostgreSQL database
  const loadData = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/devices?mountain_id=${mountain.id}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        if (json.data.length > 0) {
          const loadedNodes = json.data.map((d, index) => ({
            id: d.device_id,
            code: d.device_id,
            name: d.name || `NODUS-${d.device_id}`,
            latitude: parseFloat(d.last_lat),
            longitude: parseFloat(d.last_lng),
            altitude: Math.round(parseFloat(d.last_alt || 2000)),
            battery: d.battery_level || 100,
            status: d.status === "active" ? "Aktif" : "Standby",
            isTarget: true,
            activeOrder: index,
          }));
          setNodes(loadedNodes);
        } else {
          setNodes([]);
        }
      }
    } catch (err) {
      console.log("Device fetch error:", err.message);
    }
  }, [mountain.id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Load tracking history for selected device
  const fetchDeviceHistory = useCallback(
    async (node) => {
      try {
        const histRes = await fetch(`${API_BASE}/tracking/${node.id}/history?limit=300`);
        const histJson = await histRes.json();
        if (histJson.success && Array.isArray(histJson.data) && histJson.data.length > 0) {
          const sorted = histJson.data
            .map((h) => ({
              latitude: parseFloat(h.latitude),
              longitude: parseFloat(h.longitude),
              altitude: Math.round(parseFloat(h.altitude || 2000)),
              timestamp: h.created_at,
            }))
            .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
          setHistoryPoints(sorted);
          setSliderIndex(sorted.length - 1);
          setIsUserScrubbing(false);
          animateTrailCreation(sorted);
          return;
        }
      } catch (err) {
        console.log("History fetch error:", err.message);
      }

      // Fallback if Prau device
      if (mountain.id === "prau") {
        const fallback = PRAU_REAL_TRAIL.map((p) => ({
          latitude: p.latitude,
          longitude: p.longitude,
          altitude: Math.round(p.altitude),
          timestamp: p.timestamp,
        }));
        setHistoryPoints(fallback);
        setSliderIndex(fallback.length - 1);
        setIsUserScrubbing(false);
        animateTrailCreation(fallback);
      } else {
        const single = [
          {
            latitude: node.latitude,
            longitude: node.longitude,
            altitude: node.altitude,
            timestamp: new Date().toISOString(),
          },
        ];
        setHistoryPoints(single);
        setSliderIndex(0);
        setIsUserScrubbing(false);
        setVisibleTrailCount(1);
      }
    },
    [mountain.id, animateTrailCreation]
  );

  const dismissBottomSheet = () => {
    if (drawTimerRef.current) {
      clearInterval(drawTimerRef.current);
      drawTimerRef.current = null;
    }
    setIsUserScrubbing(false);
    setVisibleTrailCount(0);
    Animated.timing(sheetAnim, {
      toValue: 500,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setSelectedNode(null);
      setHistoryPoints([]);
      if (mapRef.current) {
        mapRef.current.animateToRegion(initialRegion, 600);
      }
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return gestureState.dy > 8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx) * 2;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          sheetAnim.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 60 || gestureState.vy > 0.5) {
          dismissBottomSheet();
        } else {
          Animated.spring(sheetAnim, {
            toValue: 0,
            tension: 75,
            friction: 10,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(sheetAnim, {
          toValue: 0,
          tension: 75,
          friction: 10,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const handleSelectNode = (node) => {
    Keyboard.dismiss();
    if (drawTimerRef.current) {
      clearInterval(drawTimerRef.current);
      drawTimerRef.current = null;
    }
    setIsUserScrubbing(false);
    setVisibleTrailCount(0);
    setSelectedNode(node);
    fetchDeviceHistory(node);

    sheetAnim.setValue(450);
    Animated.spring(sheetAnim, {
      toValue: 0,
      tension: 65,
      friction: 10,
      useNativeDriver: true,
    }).start();

    if (mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: node.latitude,
          longitude: node.longitude,
          latitudeDelta: 0.012,
          longitudeDelta: 0.012,
        },
        800
      );
    }
  };

  // Slider scrub handler: locks camera onto device ONLY while sliding; unlocks immediately when released
  const handleSliderIndexChange = useCallback(
    (newIdx) => {
      setSliderIndex(newIdx);
      if (historyPoints[newIdx] && mapRef.current) {
        const pt = historyPoints[newIdx];
        if (typeof mapRef.current.animateCamera === "function") {
          mapRef.current.animateCamera(
            {
              center: { latitude: pt.latitude, longitude: pt.longitude },
              pitch: 0,
              heading: 0,
            },
            { duration: 50 }
          );
        }
        if (typeof mapRef.current.animateToRegion === "function") {
          mapRef.current.animateToRegion(
            {
              latitude: pt.latitude,
              longitude: pt.longitude,
              latitudeDelta: 0.012,
              longitudeDelta: 0.012,
            },
            50
          );
        }
      }
    },
    [historyPoints]
  );

  const handleScrubbingChange = useCallback(
    (isScrubbing) => {
      isScrubbingRef.current = isScrubbing;
      if (isScrubbing) {
        if (drawTimerRef.current) {
          clearInterval(drawTimerRef.current);
          drawTimerRef.current = null;
        }
        setIsUserScrubbing(true);
        setVisibleTrailCount(historyPoints.length);
      }
    },
    [historyPoints.length]
  );

  const handleDeselectNode = () => {
    Keyboard.dismiss();
    dismissBottomSheet();
  };

  const handleSearchSubmit = () => {
    Keyboard.dismiss();
    const query = searchQuery.trim().toLowerCase();
    if (!query) return;

    const match = nodes.find(
      (n) =>
        n.id.toLowerCase().includes(query) ||
        (n.code && n.code.toLowerCase().includes(query)) ||
        (n.name && n.name.toLowerCase().includes(query))
    );
    if (match) {
      handleSelectNode(match);
    } else {
      Alert.alert(
        "Perangkat Tidak Ditemukan",
        `Tidak ditemukan perangkat dengan kode "${searchQuery.trim()}".`
      );
    }
  };

  // Active tracking coordinate based on timeline slider scrubbing
  const activeScrubPoint =
    selectedNode && historyPoints.length > 0
      ? historyPoints[sliderIndex] || historyPoints[historyPoints.length - 1]
      : selectedNode;

  const activeLat = activeScrubPoint ? activeScrubPoint.latitude : (selectedNode ? selectedNode.latitude : 0);
  const activeLng = activeScrubPoint ? activeScrubPoint.longitude : (selectedNode ? selectedNode.longitude : 0);
  const activeAlt = activeScrubPoint ? activeScrubPoint.altitude : (selectedNode ? selectedNode.altitude : 0);

  const formatLat = (lat) =>
    lat >= 0 ? `${lat.toFixed(5)}° N` : `${Math.abs(lat).toFixed(5)}° S`;
  const formatLng = (lng) =>
    lng >= 0 ? `${lng.toFixed(5)}° E` : `${Math.abs(lng).toFixed(5)}° W`;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Fullscreen Satellite Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType="satellite"
        initialRegion={initialRegion}
        showsCompass={false}
        showsScale={false}
        showsBuildings={false}
        showsTraffic={false}
        showsIndoors={false}
        rotateEnabled={false}
        pitchEnabled={false}
        onPress={(e) => {
          Keyboard.dismiss();
          if (isMarkerPressed.current) return;
          if (e.nativeEvent && e.nativeEvent.action === "marker-press") return;
          if (selectedNode) {
            handleDeselectNode();
          }
        }}
        onPanDrag={() => {
          Keyboard.dismiss();
        }}
      >
        {/* Mountain Basecamp Trails: Thin lines with low opacity from all basecamps */}
        {basecampTrails.map((trail) => (
          <Polyline
            key={trail.id}
            coordinates={trail.coordinates}
            strokeColor={trail.color || "rgba(255, 255, 255, 0.35)"}
            strokeWidth={2.0}
            lineCap="round"
            lineJoin="round"
          />
        ))}

        {/* Small Basecamp Origin Dots */}
        {basecampTrails.map((trail) => (
          <Marker
            key={`bc-${trail.id}`}
            coordinate={trail.basecampCoord}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            pointerEvents="none"
          >
            <View style={styles.basecampMarkerDot}>
              <View style={styles.basecampInnerDot} />
            </View>
          </Marker>
        ))}

        {/* Selected Device Traveled Path & History */}
        {selectedNode && historyPoints.length > 1 && (
          <>
            {/* Full historical trail path: visible when scrubbing to a past point */}
            {(isUserScrubbing || sliderIndex < historyPoints.length - 1) && (
              <Polyline
                key={`device-full-trail-${selectedNode.id}`}
                coordinates={historyPoints.map((p) => ({
                  latitude: p.latitude,
                  longitude: p.longitude,
                }))}
                strokeColor="rgba(255, 122, 0, 0.38)"
                strokeWidth={5.0}
                lineCap="round"
                lineJoin="round"
                zIndex={8}
              />
            )}
            {/* Active progressive path:
                - If user scrubs: draws up to scrubbed point (sliderIndex + 1)
                - On initial device selection: smoothly draws the path line over 2.0s to waiting device icon
            */}
            <Polyline
              key={`device-active-trail-${selectedNode.id}`}
              coordinates={historyPoints
                .slice(
                  0,
                  isUserScrubbing || sliderIndex < historyPoints.length - 1
                    ? sliderIndex + 1
                    : visibleTrailCount
                )
                .map((p) => ({
                  latitude: p.latitude,
                  longitude: p.longitude,
                }))}
              strokeColor="#FF6200"
              strokeWidth={3.8}
              lineCap="round"
              lineJoin="round"
              zIndex={9}
            />
          </>
        )}

        {/* Unselected: Render signal transmitter beacon with minimalist low-opacity animation */}
        {!selectedNode &&
          nodes.map((node) => (
            <Marker
              key={node.id}
              coordinate={{
                latitude: node.latitude,
                longitude: node.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
              centerOffset={{ x: 0, y: 0 }}
              tracksViewChanges={true}
              onPress={(e) => {
                if (e && e.stopPropagation) e.stopPropagation();
                isMarkerPressed.current = true;
                setTimeout(() => {
                  isMarkerPressed.current = false;
                }, 300);
                handleSelectNode(node);
              }}
            >
              <SignalTransmitterBeacon />
            </Marker>
          ))}

        {/* Selected: Render the active node pin with exact container dimensions (zero drift on zoom) */}
        {selectedNode && (
          <Marker
            key={`selected-${selectedNode.id}`}
            coordinate={{
              latitude: activeLat,
              longitude: activeLng,
            }}
            anchor={{ x: 0.5, y: 1.0 }}
            centerOffset={{ x: 0, y: -24 }}
            tracksViewChanges={false}
            onPress={(e) => {
              if (e && e.stopPropagation) e.stopPropagation();
            }}
          >
            <View style={styles.pinMarkerWrapper}>
              <Svg width={38} height={48} viewBox="0 0 38 48" fill="none">
                <Path
                  d="M19 0C8.50659 0 0 8.50659 0 19C0 29 14.5 44.5 19 48C23.5 44.5 38 29 38 19C38 8.50659 29.4934 0 19 0Z"
                  fill="#FF5500"
                />
                <Circle cx="19" cy="19" r="7.5" fill="#FFFFFF" />
                <Circle cx="19" cy="19" r="4.2" fill="#FF5500" />
              </Svg>
            </View>
          </Marker>
        )}
      </MapView>

      {/* Top Floating Bar matching Image 1 & 2 */}
      <View style={styles.topBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <BlurView intensity={35} tint="dark" style={styles.glassBtn}>
            <Feather name="arrow-left" size={20} color="#FFFFFF" />
          </BlurView>
        </TouchableOpacity>

        <View style={styles.mountainPillWrapper}>
          <BlurView intensity={35} tint="dark" style={styles.mountainPill}>
            <FontAwesome5 name="mountain" size={15} color="#FFFFFF" />
            <Text style={styles.mountainPillTitle}>{mountain.name}</Text>
          </BlurView>
        </View>
      </View>

      {/* Screen 2: Floating Search Pill at Bottom (when overviewing map and devices exist) */}
      {!selectedNode && nodes.length > 0 && (
        <Animated.View
          style={[
            styles.searchBottomContainer,
            {
              bottom: Animated.add(28, keyboardHeight),
            },
          ]}
        >
          <BlurView intensity={50} tint="dark" style={styles.searchGlassBottom}>
            <TextInput
              placeholder="Masukkan kode nodus"
              placeholderTextColor="#CBD5E1"
              style={styles.searchBottomInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
            />
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.searchIconBtnCircle}
              onPress={handleSearchSubmit}
            >
              <Feather name="search" size={19} color="#E2E8F0" />
            </TouchableOpacity>
          </BlurView>
        </Animated.View>
      )}

      {/* Empty State Banner (when no nodes registered in this mountain) */}
      {!selectedNode && nodes.length === 0 && (
        <View style={styles.emptyCardContainer}>
          <BlurView intensity={55} tint="dark" style={styles.emptyCardGlass}>
            <View style={styles.emptyCardIcon}>
              <Feather name="info" size={18} color="#FF7A00" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.emptyCardTitle}>Belum Ada Perangkat Aktif</Text>
              <Text style={styles.emptyCardSubtitle}>
                Kawasan {mountain.name} belum memiliki node NODUS terdaftar. Daftarkan perangkat di Nodus Web Admin untuk memantau.
              </Text>
            </View>
          </BlurView>
        </View>
      )}

      {/* Screen 1: Full-width Bottom Sheet Card (when node is selected) */}
      {selectedNode && (
        <Animated.View
          style={[
            styles.bottomSheetWrapper,
            {
              transform: [{ translateY: sheetAnim }],
            },
          ]}
          {...panResponder.panHandlers}
        >
          <BlurView intensity={65} tint="dark" style={styles.bottomSheetGlass}>
            {/* Drag handle bar */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleDeselectNode}
              style={styles.handleBarTouch}
            >
              <View style={styles.handleBar} />
            </TouchableOpacity>

            {/* Row 1: ID & Battery Pill */}
            <View style={styles.idRow}>
              <Text style={styles.nodeTitleText}>ID: {selectedNode.id}</Text>

              <View style={styles.batteryBadge}>
                <MaterialCommunityIcons name="battery-charging" size={16} color="#FF7A00" />
                <Text style={styles.batteryText}>{selectedNode.battery || 85}%</Text>
              </View>
            </View>

            {/* Row 2: Metrics Tiles (COORDINATES & ALTITUDE) */}
            <View style={styles.metricsRow}>
              <View style={styles.metricTile}>
                <Text style={styles.metricLabel}>COORDINATES</Text>
                <Text style={styles.metricCoordValue}>
                  {`${formatLat(activeLat)}\n${formatLng(activeLng)}`}
                </Text>
              </View>

              <View style={styles.metricTile}>
                <Text style={styles.metricLabel}>ALTITUDE</Text>
                <Text style={styles.metricAltValue}>
                  {Number(activeAlt || 2156).toLocaleString()} m
                </Text>
              </View>
            </View>

            {/* Row 3: Riwayat Pendakian Slider & Scrubber */}
            <TimelineSlider
              points={historyPoints}
              currentIndex={sliderIndex}
              onChangeIndex={handleSliderIndexChange}
              onScrubbingChange={handleScrubbingChange}
            />
          </BlurView>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080C10",
  },
  map: {
    width,
    height,
  },
  topBar: {
    position: "absolute",
    top: 52,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    zIndex: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.25)",
    backgroundColor: "rgba(20, 26, 30, 0.45)",
  },
  glassBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  mountainPillWrapper: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.25)",
    backgroundColor: "rgba(20, 26, 30, 0.45)",
  },
  mountainPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10,
  },
  mountainPillTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Geist_500Medium",
  },
  pinMarkerWrapper: {
    width: 38,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  basecampMarkerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  basecampInnerDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: "#FFFFFF",
  },
  nodusBeaconContainer: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  nodusSignalWave: {
    position: "absolute",
    borderWidth: 1.5,
    borderColor: "#FF7A00",
    backgroundColor: "rgba(255, 122, 0, 0.08)",
  },
  nodusBeaconOuter: {
    position: "absolute",
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 98, 0, 0.20)",
    borderWidth: 1,
    borderColor: "rgba(255, 98, 0, 0.40)",
  },
  nodusBeaconRing: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#FF6200",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  nodusBeaconCore: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: "#FFFFFF",
  },
  searchBottomContainer: {
    position: "absolute",
    bottom: 28,
    left: 18,
    right: 18,
    borderRadius: 30,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
    zIndex: 20,
  },
  searchGlassBottom: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    paddingRight: 8,
    height: 58,
    borderRadius: 30,
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.20)",
    backgroundColor: "rgba(26, 34, 30, 0.65)",
  },
  searchBottomInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Geist_400Regular",
    padding: 0,
  },
  searchIconBtnCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomSheetWrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    width: "100%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.55,
    shadowRadius: 18,
    elevation: 24,
    zIndex: 25,
  },
  bottomSheetGlass: {
    paddingHorizontal: 22,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 38 : 26,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopWidth: 1.2,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderColor: "rgba(255, 255, 255, 0.22)",
    backgroundColor: "rgba(20, 26, 24, 0.90)",
  },
  handleBarTouch: {
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 32,
    marginBottom: 8,
  },
  handleBar: {
    width: 48,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
    alignSelf: "center",
  },
  idRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  nodeTitleText: {
    color: "#FFFFFF",
    fontSize: 25,
    fontFamily: "Geist_700Bold",
    letterSpacing: 0.5,
  },
  batteryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(255, 122, 0, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(255, 122, 0, 0.35)",
  },
  batteryText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontFamily: "Geist_700Bold",
  },
  metricsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  metricTile: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  metricLabel: {
    color: "#FF7A00",
    fontSize: 11,
    fontFamily: "Geist_700Bold",
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  metricCoordValue: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: "Geist_700Bold",
    lineHeight: 21,
  },
  metricAltValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontFamily: "Geist_700Bold",
    marginTop: 4,
  },
  /* Riwayat Pendakian Slider Section */
  timelineContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  timelineHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  timelineTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timelineTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Geist_600SemiBold",
  },
  timestampCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.35)",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 122, 0, 0.25)",
  },
  timestampText: {
    color: "#FFB066",
    fontSize: 12.5,
    fontFamily: "Geist_700Bold",
    letterSpacing: 0.3,
  },
  sliderTouchArea: {
    height: 28,
    justifyContent: "center",
    position: "relative",
  },
  sliderTrackBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    overflow: "hidden",
  },
  sliderTrackFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FF6200",
  },
  sliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FFFFFF",
    borderWidth: 3.5,
    borderColor: "#FF6200",
    top: 5,
    shadowColor: "#FF6200",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
    elevation: 4,
  },
  timelineFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  timelineBoundText: {
    color: "#94A3B8",
    fontSize: 10.5,
    fontFamily: "Geist_500Medium",
  },
  emptyCardContainer: {
    position: "absolute",
    bottom: 30,
    left: 18,
    right: 18,
    borderRadius: 22,
    overflow: "hidden",
    zIndex: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  emptyCardGlass: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 14,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.20)",
    backgroundColor: "rgba(20, 26, 24, 0.88)",
  },
  emptyCardIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 122, 0, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(255, 122, 0, 0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyCardTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontFamily: "Geist_600SemiBold",
  },
  emptyCardSubtitle: {
    color: "#94A3B8",
    fontSize: 11,
    fontFamily: "Geist_400Regular",
    marginTop: 3,
    lineHeight: 16,
  },
});
