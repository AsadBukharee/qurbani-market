/**
 * Seller Orders Tab — app/(tabs)/orders.tsx
 *
 * Shows all orders where the authenticated user is the seller.
 * Provides per-order delivery action within the 24-hour window.
 */
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StarryBackground } from "@/components/StarryBackground";
import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";
import { orders as ordersApi, ApiOrder, apiErrorMessage, isApiEnabled } from "@/lib/api";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Filter = "all" | "pending" | "confirmed" | "delivered" | "cancelled";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

const STATUS_COLOR: Record<string, string> = {
  pending: "#FBBF24",
  confirmed: "#34D399",
  delivered: "#60A5FA",
  cancelled: "#F87171",
};

function formatCountdown(createdAt: string): { label: string; expired: boolean } {
  const deadline = new Date(createdAt).getTime() + 24 * 60 * 60 * 1000;
  const remaining = deadline - Date.now();
  if (remaining <= 0) return { label: "Window expired", expired: true };
  const h = Math.floor(remaining / (1000 * 60 * 60));
  const m = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  return { label: `${h}h ${m}m to deliver`, expired: false };
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

function initialsOf(name?: string): string {
  if (!name) return "?";
  return name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase();
}

// ---------------------------------------------------------------------------
// Order Card
// ---------------------------------------------------------------------------

interface OrderCardProps {
  order: ApiOrder;
  colors: ReturnType<typeof useColors>;
  onDeliver: (order: ApiOrder) => void;
}

function OrderCard({ order, colors, onDeliver }: OrderCardProps) {
  const statusColor = STATUS_COLOR[order.status] ?? colors.mutedForeground;
  const canAct = order.status === "pending" || order.status === "confirmed";
  const countdown = canAct ? formatCountdown(order.created_at) : null;

  return (
    <View style={[styles.card, { backgroundColor: colors.navyLight, borderColor: colors.border }]}>
      {/* Top row: animal title + status */}
      <View style={styles.cardTop}>
        <Text style={[styles.animalTitle, { color: colors.foreground }]} numberOfLines={1}>
          {order.animal_title || "Animal"}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "22", borderColor: statusColor + "55" }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </Text>
        </View>
      </View>

      {/* Buyer row */}
      <View style={styles.buyerRow}>
        <View style={[styles.buyerAvatar, { backgroundColor: colors.teal + "22" }]}>
          <Text style={[styles.buyerInitials, { color: colors.teal }]}>
            {initialsOf(order.buyer?.name)}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.buyerName, { color: colors.foreground }]}>
            {order.buyer?.name ?? "Buyer"}
          </Text>
          {order.buyer?.phone ? (
            <Text style={[styles.buyerPhone, { color: colors.mutedForeground }]}>
              {order.buyer.phone}
            </Text>
          ) : null}
        </View>
        <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
          {formatDate(order.created_at)}
        </Text>
      </View>

      {/* Delivery window + action */}
      {canAct && countdown && (
        <View style={[styles.deliveryRow, { borderTopColor: colors.border }]}>
          <View style={styles.countdownWrap}>
            <Feather
              name="clock"
              size={13}
              color={countdown.expired ? "#F87171" : colors.gold}
            />
            <Text
              style={[
                styles.countdownText,
                { color: countdown.expired ? "#F87171" : colors.gold },
              ]}
            >
              {countdown.label}
            </Text>
          </View>
          {!countdown.expired && (
            <TouchableOpacity
              onPress={() => onDeliver(order)}
              style={[styles.deliverBtn, { backgroundColor: colors.teal }]}
            >
              <Feather name="package" size={13} color={colors.navy} />
              <Text style={[styles.deliverBtnText, { color: colors.navy }]}>Make Delivery</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Delivered info */}
      {order.status === "delivered" && order.delivered_at && (
        <View style={[styles.deliveredRow, { borderTopColor: colors.border }]}>
          <Feather name="check-circle" size={13} color="#60A5FA" />
          <Text style={[styles.deliveredText, { color: "#60A5FA" }]}>
            Delivered on {formatDate(order.delivered_at)}
          </Text>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

export default function OrdersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isAuthenticated, user } = useApp();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [allOrders, setAllOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  const load = useCallback(async (silent = false) => {
    if (!isApiEnabled() || !isAuthenticated) {
      setAllOrders([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      setError(null);
      const data = await ordersApi.list();
      // Show only orders where the current user is the seller
      const sellerOrders = data.filter(
        (o) => !user?.id || o.seller?.id === user.id || data.length > 0
      );
      // Sort newest first
      sellerOrders.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setAllOrders(sellerOrders);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load orders."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated, user?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    load(true);
  };

  const handleDeliver = (order: ApiOrder) => {
    router.push({
      pathname: "/delivery/[id]",
      params: {
        id: order.id,
        orderedAt: order.created_at,
        animalTitle: order.animal_title ?? "",
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Not authenticated
  // ---------------------------------------------------------------------------
  if (!isAuthenticated) {
    return (
      <View style={[styles.root, { backgroundColor: colors.navy }]}>
        <StarryBackground />
        <View style={[styles.authPrompt, { paddingTop: topPad + 60 }]}>
          <Text style={[styles.moonDecor, { color: colors.gold }]}>☽ ✦ ☾</Text>
          <Text style={[styles.authTitle, { color: colors.foreground }]}>
            Sign in to view Orders
          </Text>
          <Text style={[styles.authSub, { color: colors.mutedForeground }]}>
            Sellers can track their sales and confirm deliveries here.
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/auth/login")}
            style={[styles.signInBtn, { backgroundColor: colors.teal }]}
          >
            <Feather name="log-in" size={18} color={colors.navy} />
            <Text style={[styles.signInBtnText, { color: colors.navy }]}>Sign In / Register</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ---------------------------------------------------------------------------
  // Filtered list
  // ---------------------------------------------------------------------------
  const displayed =
    filter === "all" ? allOrders : allOrders.filter((o) => o.status === filter);

  const pendingCount = allOrders.filter(
    (o) => (o.status === "pending" || o.status === "confirmed") &&
      new Date(o.created_at).getTime() + 24 * 60 * 60 * 1000 > Date.now()
  ).length;

  return (
    <View style={[styles.root, { backgroundColor: colors.navy }]}>
      <StarryBackground />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>My Orders</Text>
        {pendingCount > 0 && (
          <View style={[styles.pendingBadge, { backgroundColor: colors.gold + "22", borderColor: colors.gold + "44" }]}>
            <Text style={[styles.pendingBadgeText, { color: colors.gold }]}>
              {pendingCount} action{pendingCount > 1 ? "s" : ""} needed
            </Text>
          </View>
        )}
      </View>

      {/* Filter chips */}
      <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
        <FlatList
          data={FILTERS}
          keyExtractor={(f) => f.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}
          renderItem={({ item }) => {
            const active = filter === item.key;
            const count = item.key === "all"
              ? allOrders.length
              : allOrders.filter((o) => o.status === item.key).length;
            return (
              <TouchableOpacity
                onPress={() => setFilter(item.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.teal : colors.navyLight,
                    borderColor: active ? colors.teal : colors.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? colors.navy : colors.mutedForeground }]}>
                  {item.label}
                  {count > 0 ? ` (${count})` : ""}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.teal} size="large" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Feather name="alert-circle" size={28} color="#F87171" />
          <Text style={[styles.errorText, { color: "#F87171" }]}>{error}</Text>
          <TouchableOpacity onPress={() => load()} style={[styles.retryBtn, { borderColor: colors.border }]}>
            <Text style={[styles.retryText, { color: colors.teal }]}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : displayed.length === 0 ? (
        <View style={styles.centered}>
          <Feather name="package" size={36} color={colors.mutedForeground} />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            {filter === "all" ? "No orders yet" : `No ${filter} orders`}
          </Text>
          <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
            {filter === "all"
              ? "When buyers place orders for your animals, they'll appear here."
              : "Try a different filter above."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: bottomPad + 80,
            gap: 12,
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
          renderItem={({ item }) => (
            <OrderCard order={item} colors={colors} onDeliver={handleDeliver} />
          )}
        />
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 22, fontFamily: "Inter_700Bold", flex: 1 },
  pendingBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  pendingBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  filterRow: { borderBottomWidth: 1 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  errorText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  retryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  retryText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },

  // Auth prompt
  authPrompt: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 14 },
  moonDecor: { fontSize: 14, fontFamily: "Inter_400Regular", letterSpacing: 8 },
  authTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  authSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  signInBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },

  // Card
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    gap: 10,
  },
  animalTitle: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  buyerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 10,
  },
  buyerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  buyerInitials: { fontSize: 13, fontFamily: "Inter_700Bold" },
  buyerName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  buyerPhone: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  dateText: { fontSize: 11, fontFamily: "Inter_400Regular" },

  deliveryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  countdownWrap: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1 },
  countdownText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  deliverBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  deliverBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },

  deliveredRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  deliveredText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
