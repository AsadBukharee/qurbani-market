/**
 * MapPreview — interactive map using react-native-maps.
 *
 * Features:
 *  - Pan and zoom enabled
 *  - Golden pin marker
 *  - Auto-refreshes / animates to region after initial render
 *  - Falls back to a static empty state when no coordinates
 *  - On web: falls back to OpenStreetMap static tiles (react-native-maps is native-only)
 */
import { Feather } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Image, Platform, StyleSheet, Text, View } from "react-native";

interface Props {
  lat: number | null | undefined;
  lon: number | null | undefined;
  /** Visual height of the preview. Default 160. */
  height?: number;
  /** Pin color. Defaults to brand gold. */
  pinColor?: string;
  /** Background while tiles load / when no coord. */
  bg?: string;
  /** Border radius applied to the outer container. Default 14. */
  radius?: number;
  /** Text shown when no coordinate is available. */
  emptyText?: string;
}

// Only import react-native-maps on native platforms
let MapView: any = null;
let Marker: any = null;
if (Platform.OS !== "web") {
  try {
    const maps = require("react-native-maps");
    MapView = maps.default;
    Marker = maps.Marker;
  } catch {
    // Fallback if not available
  }
}

export function MapPreview({
  lat,
  lon,
  height = 160,
  pinColor = "#C9A24C",
  bg = "#0B1E2D",
  radius = 14,
  emptyText = 'Tap "Use Current Location" to drop a pin',
}: Props) {
  const mapRef = useRef<any>(null);

  const hasCoord =
    typeof lat === "number" &&
    typeof lon === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lon);

  // After the map renders, animate to the target region to force a tile refresh
  useEffect(() => {
    if (!hasCoord || !mapRef.current) return;
    // Small delay to ensure the native map is ready for commands
    const timer = setTimeout(() => {
      mapRef.current?.animateToRegion(
        {
          latitude: lat as number,
          longitude: lon as number,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        },
        400
      );
    }, 100);
    return () => clearTimeout(timer);
  }, [lat, lon, hasCoord]);

  // Empty state
  if (!hasCoord) {
    return (
      <View
        style={[
          styles.wrap,
          styles.empty,
          { height, backgroundColor: bg, borderRadius: radius },
        ]}
      >
        <Feather name="map" size={22} color="#64748B" />
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  // Web fallback — use static OpenStreetMap tiles centered on the pin
  if (Platform.OS === "web" || !MapView) {
    const Z = 15;
    const lonN = lon as number;
    const latN = lat as number;
    const tileX = Math.floor(((lonN + 180) / 360) * Math.pow(2, Z));
    const r = (latN * Math.PI) / 180;
    const tileY = Math.floor(
      ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Math.pow(2, Z)
    );
    const tileUrl = `https://tile.openstreetmap.org/${Z}/${tileX}/${tileY}.png`;

    return (
      <View
        style={[
          styles.wrap,
          { height, backgroundColor: bg, borderRadius: radius },
        ]}
      >
        <Image
          source={{ uri: tileUrl }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
          <Feather name="map-pin" size={28} color={pinColor} style={{ marginTop: -14 }} />
        </View>
        <View style={styles.webBadge}>
          <Text style={styles.webBadgeText}>Preview</Text>
        </View>
      </View>
    );
  }

  // Native — full interactive map
  return (
    <View style={[styles.wrap, { height, borderRadius: radius }]}>
      <MapView
        ref={mapRef}
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        initialRegion={{
          latitude: lat as number,
          longitude: lon as number,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        }}
        mapType="standard"
        showsUserLocation={false}
        showsMyLocationButton={false}
        zoomEnabled={true}
        scrollEnabled={true}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        loadingEnabled={true}
        loadingIndicatorColor={pinColor}
        loadingBackgroundColor={bg}
      >
        <Marker
          coordinate={{
            latitude: lat as number,
            longitude: lon as number,
          }}
          pinColor={pinColor}
          title="Animal Location"
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    position: "relative",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.25)",
    borderStyle: "dashed",
  },
  emptyText: {
    marginTop: 6,
    color: "#94A3B8",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  webBadge: {
    position: "absolute",
    right: 8,
    bottom: 8,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  webBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontFamily: "Inter_500Medium",
  },
});
