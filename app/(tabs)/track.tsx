import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
  Image,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useT } from "@/lib/i18n";

const MOCK_TRACKED = [
  {
    id: "QYzkv7Ld",
    name: "Beetal Bakra – Premium",
    category: "goat",
    weight: "38 kg",
    price: 45000,
    status: "in_transit",
    statusLabel: "In Transit",
    estimatedDate: "Jun 5, 2026",
    seller: "Abdul Rehman",
    route: "Lahore → Karachi",
    image: require("../../assets/images/goat_featured.png"),
    steps: [
      { label: "Order Confirmed", done: true, date: "May 28" },
      { label: "Dispatched", done: true, date: "May 30" },
      { label: "In Transit", done: true, date: "Jun 1" },
      { label: "Out for Delivery", done: false, date: "Jun 4 (est.)" },
      { label: "Delivered", done: false, date: "Jun 5 (est.)" },
    ],
  },
  {
    id: "BmPqXz3A",
    name: "Sahiwal Cow – A Grade",
    category: "cow",
    weight: "350 kg",
    price: 285000,
    status: "delivered",
    statusLabel: "Delivered",
    estimatedDate: "May 28, 2026",
    seller: "Mohammed Tariq",
    route: "Karachi",
    image: require("../../assets/images/cow_featured.png"),
    steps: [
      { label: "Order Confirmed", done: true, date: "May 20" },
      { label: "Dispatched", done: true, date: "May 22" },
      { label: "In Transit", done: true, date: "May 24" },
      { label: "Out for Delivery", done: true, date: "May 27" },
      { label: "Delivered", done: true, date: "May 28" },
    ],
  },
  {
    id: "NrKwLp9C",
    name: "Dumba – Show Quality",
    category: "sheep",
    weight: "55 kg",
    price: 75000,
    status: "pending",
    statusLabel: "Pending",
    estimatedDate: "Jun 8, 2026",
    seller: "Ahmed Khan",
    route: "Faisalabad",
    image: require("../../assets/images/sheep_featured.png"),
    steps: [
      { label: "Order Confirmed", done: true, date: "Jun 1" },
      { label: "Dispatched", done: false, date: "Jun 3 (est.)" },
      { label: "In Transit", done: false, date: "—" },
      { label: "Out for Delivery", done: false, date: "—" },
      { label: "Delivered", done: false, date: "Jun 8 (est.)" },
    ],
  },
];

const STATUS_COLOR: Record<string, string> = {
  in_transit: "#3B82F6",
  delivered: "#22C55E",
  pending: "#F59E0B",
};

export default function TrackScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const t = useT();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Mock refresh delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.navy }]}>
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: topPad + 12,
            backgroundColor: colors.navyLight,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          {t("tab.track")}
        </Text>
        <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
          Live delivery status for your animals
        </Text>
      </View>

      <FlatList
        data={MOCK_TRACKED}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: 16,
          gap: 14,
          paddingBottom: bottomPad + 90,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.gold}
            colors={[colors.gold]}
            progressBackgroundColor={colors.navyMid}
          />
        }
        renderItem={({ item }) => {
          const isExpanded = expanded === item.id;
          const statusColor = STATUS_COLOR[item.status] ?? colors.mutedForeground;
          const completedSteps = item.steps.filter((s) => s.done).length;
          const totalSteps = item.steps.length;
          const progress = completedSteps / totalSteps;

          return (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => setExpanded(isExpanded ? null : item.id)}
              style={[
                styles.card,
                { backgroundColor: colors.navyLight, borderColor: colors.border },
              ]}
            >
              <View style={styles.cardTop}>
                <Image
                  source={item.image}
                  style={styles.thumb}
                  resizeMode="cover"
                />
                <View style={styles.cardInfo}>
                  <Text
                    style={[styles.cardName, { color: colors.foreground }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <View style={styles.metaRow}>
                    <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
                      {item.route}
                    </Text>
                  </View>
                  <Text style={[styles.cardPrice, { color: colors.gold }]}>
                    Rs. {item.price.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.cardRight}>
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor: statusColor + "22",
                        borderColor: statusColor + "55",
                      },
                    ]}
                  >
                    <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                    <Text style={[styles.statusText, { color: statusColor }]}>
                      {item.statusLabel}
                    </Text>
                  </View>
                  <Text style={[styles.idBadge, { color: colors.mutedForeground }]}>
                    #{item.id}
                  </Text>
                  <Feather
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={colors.mutedForeground}
                  />
                </View>
              </View>

              <View style={styles.progressSection}>
                <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress * 100}%` as any,
                        backgroundColor: statusColor,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.progressLabel, { color: colors.mutedForeground }]}>
                  {completedSteps}/{totalSteps} steps · Est. {item.estimatedDate}
                </Text>
              </View>

              {isExpanded && (
                <View
                  style={[
                    styles.stepsSection,
                    { borderTopColor: colors.border },
                  ]}
                >
                  {item.steps.map((step, idx) => (
                    <View key={idx} style={styles.stepRow}>
                      <View style={styles.stepIconCol}>
                        <View
                          style={[
                            styles.stepCircle,
                            {
                              backgroundColor: step.done ? statusColor : "transparent",
                              borderColor: step.done ? statusColor : colors.border,
                            },
                          ]}
                        >
                          {step.done && (
                            <Feather name="check" size={10} color="#fff" />
                          )}
                        </View>
                        {idx < item.steps.length - 1 && (
                          <View
                            style={[
                              styles.stepLine,
                              {
                                backgroundColor: item.steps[idx + 1].done
                                  ? statusColor
                                  : colors.border,
                              },
                            ]}
                          />
                        )}
                      </View>
                      <View style={styles.stepContent}>
                        <Text
                          style={[
                            styles.stepLabel,
                            {
                              color: step.done
                                ? colors.foreground
                                : colors.mutedForeground,
                              fontFamily: step.done
                                ? "Inter_600SemiBold"
                                : "Inter_400Regular",
                            },
                          ]}
                        >
                          {step.label}
                        </Text>
                        <Text
                          style={[styles.stepDate, { color: colors.mutedForeground }]}
                        >
                          {step.date}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerBar: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardTop: {
    flexDirection: "row",
    padding: 14,
    gap: 12,
    alignItems: "center",
  },
  thumb: {
    width: 62,
    height: 62,
    borderRadius: 10,
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  cardName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  metaText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  cardPrice: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  cardRight: {
    alignItems: "flex-end",
    gap: 6,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  idBadge: {
    fontSize: 9,
    fontFamily: "Inter_500Medium",
  },
  progressSection: {
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 6,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 2,
  },
  progressLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  stepsSection: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  stepRow: {
    flexDirection: "row",
    gap: 12,
  },
  stepIconCol: {
    alignItems: "center",
    width: 20,
  },
  stepCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  stepLine: {
    width: 2,
    flex: 1,
    minHeight: 16,
    marginVertical: 2,
  },
  stepContent: {
    flex: 1,
    paddingBottom: 12,
    gap: 1,
  },
  stepLabel: {
    fontSize: 13,
  },
  stepDate: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
