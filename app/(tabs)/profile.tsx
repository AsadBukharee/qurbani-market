import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StarryBackground } from "@/components/StarryBackground";
import { AnimalCard } from "@/components/AnimalCard";
import { useApp } from "@/contexts/AppContext";
import { useColors } from "@/hooks/useColors";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, isAuthenticated, logout, listings, favorites, coupons, platformConfig, updateUserRole, refreshListings } = useApp();
  const [switching, setSwitching] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshListings();
    setRefreshing(false);
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const handleSwitchRole = async () => {
    if (!user) return;
    const newRole = user.role === "seller" ? "buyer" : "seller";
    
    Alert.alert(
      "Switch Role",
      `Are you sure you want to switch to ${newRole} mode?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Switch",
          onPress: async () => {
            setSwitching(true);
            const res = await updateUserRole(newRole);
            setSwitching(false);
            if (!res.ok) {
              Alert.alert("Error", res.error);
            }
          },
        },
      ]
    );
  };

  const myListings = listings.filter((l) => l.seller.id === user?.id || l.seller.id === "me");
  const favListings = listings.filter((l) => favorites.includes(l.id));

  if (!isAuthenticated) {
    return (
      <View style={[styles.root, { backgroundColor: colors.navy }]}>
        <StarryBackground />
        <View style={[styles.authPrompt, { paddingTop: topPad + 60 }]}>
          <Text style={[styles.moonDecor, { color: colors.gold }]}>☽ ✦ ☾</Text>
          <Text style={[styles.authTitle, { color: colors.foreground }]}>
            Join Qurbani Market
          </Text>
          <Text style={[styles.authSub, { color: colors.mutedForeground }]}>
            Sign in to sell animals, save favorites & manage your listings
          </Text>
          <TouchableOpacity
            onPress={() => router.push("/auth/login")}
            style={[styles.signInBtn, { backgroundColor: colors.teal }]}
          >
            <Feather name="log-in" size={18} color={colors.navy} />
            <Text style={[styles.signInBtnText, { color: colors.navy }]}>
              Sign In / Register
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.navy }]}>
      <StarryBackground />
      <ScrollView
        contentContainerStyle={{
          paddingTop: topPad + 16,
          paddingHorizontal: 20,
          paddingBottom: bottomPad + 80,
          gap: 20,
        }}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.gold}
            colors={[colors.gold]}
            progressBackgroundColor={colors.navyMid}
          />
        }
      >
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.navyLight, borderColor: colors.gold + "33" }]}>
          <View style={[styles.avatar, { backgroundColor: colors.teal + "22", borderColor: colors.teal, overflow: "hidden" }]}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, { color: colors.teal }]}>
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </Text>
            )}
          </View>
          <View style={styles.profileInfo}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View>
                <Text style={[styles.userName, { color: colors.foreground }]}>{user?.name || "User"}</Text>
                <Text style={[styles.userPhone, { color: colors.mutedForeground }]}>{user?.phone || ""}</Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push("/profile/edit")}
                style={[styles.editIconBtn, { backgroundColor: colors.navyMid, borderColor: colors.border }]}
              >
                <Feather name="edit-2" size={14} color={colors.gold} />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <TouchableOpacity
                onPress={handleSwitchRole}
                disabled={switching}
                style={[styles.roleBadge, { backgroundColor: colors.gold + "22", borderColor: colors.gold + "44" }]}
              >
                {switching ? (
                  <ActivityIndicator size="small" color={colors.gold} style={{ transform: [{ scale: 0.7 }] }} />
                ) : (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Text style={[styles.roleText, { color: colors.gold }]}>
                      {user?.role === "seller" ? "Seller" : "Buyer"}
                    </Text>
                    <Feather name="refresh-cw" size={10} color={colors.gold} />
                  </View>
                )}
              </TouchableOpacity>

              {user?.isVerified ? (
                <View style={[styles.verifiedBadge, { backgroundColor: colors.teal + "22", borderColor: colors.teal + "44" }]}>
                  <Feather name="check-circle" size={12} color={colors.teal} />
                  <Text style={[styles.verifiedText, { color: colors.teal }]}>Verified</Text>
                </View>
              ) : (
                <TouchableOpacity
                  onPress={() => {
                    const num = (platformConfig as any)?.whatsapp_number?.replace(/[^0-9]/g, "") ?? "923417070873";
                    const msg = encodeURIComponent(`Hi, I am ${user?.name}. I would like to apply for seller verification.`);
                    Linking.openURL(`https://wa.me/${num}?text=${msg}`);
                  }}
                  style={[styles.verifyBtn, { backgroundColor: colors.teal + "22", borderColor: colors.teal + "44" }]}
                >
                  <Feather name="shield" size={12} color={colors.teal} />
                  <Text style={[styles.verifyBtnText, { color: colors.teal }]}>Get Verified</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: "My Listings", value: myListings.length.toString(), icon: "list", route: "/my-ads" },
            { label: "Favorites", value: favListings.length.toString(), icon: "heart", route: "/wishlist" },
            { label: "Rating", value: "5.0", icon: "star", route: user?.id ? `/seller/${user.id}` : undefined },
          ].map((stat) => (
            <TouchableOpacity
              key={stat.label}
              onPress={() => stat.route && router.push(stat.route as any)}
              activeOpacity={0.7}
              style={[styles.statCard, { backgroundColor: colors.navyLight, borderColor: colors.border }]}
            >
              <Feather name={stat.icon as any} size={18} color={colors.teal} />
              <Text style={[styles.statValue, { color: colors.foreground }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{stat.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* My Listings */}
        {myListings.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>My Listings</Text>
            {myListings.map((listing) => (
              <AnimalCard
                key={listing.id}
                listing={listing}
                onPress={() => router.push(`/animal/${listing.id}`)}
              />
            ))}
          </View>
        )}

        {/* Favorites */}
        {favListings.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Saved Animals</Text>
            {favListings.map((listing) => (
              <AnimalCard
                key={listing.id}
                listing={listing}
                onPress={() => router.push(`/animal/${listing.id}`)}
              />
            ))}
          </View>
        )}

        {favListings.length === 0 && myListings.length === 0 && (
          <View style={styles.emptySection}>
            <Feather name="heart" size={36} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No favorites or listings yet
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/(tabs)/listings")}
              style={[styles.browseBtn, { borderColor: colors.teal }]}
            >
              <Text style={[styles.browseBtnText, { color: colors.teal }]}>Browse Animals</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* My Ads */}
        <TouchableOpacity
          onPress={() => router.push("/my-ads")}
          style={[styles.settingsBtn, { backgroundColor: colors.navyLight, borderColor: colors.gold + "44" }]}
        >
          <Feather name="list" size={18} color={colors.gold} />
          <Text style={[styles.settingsBtnText, { color: colors.gold }]}>My Ads</Text>
          <Feather name="chevron-right" size={16} color={colors.gold + "88"} />
        </TouchableOpacity>

        {/* Coupon Codes */}
        <TouchableOpacity
          onPress={() => router.push("/seller/settings")}
          style={[styles.settingsBtn, { backgroundColor: colors.navyLight, borderColor: colors.gold + "44" }]}
        >
          <Feather name="tag" size={18} color={colors.gold} />
          <Text style={[styles.settingsBtnText, { color: colors.gold }]}>Coupon Codes</Text>
          <View style={[styles.couponCount, { backgroundColor: colors.gold + "22" }]}>
            <Text style={[styles.couponCountText, { color: colors.gold }]}>
              {coupons.filter((c) => c.sellerId === user?.id).length}
            </Text>
          </View>
          <Feather name="chevron-right" size={16} color={colors.gold + "88"} />
        </TouchableOpacity>

        {/* Messages */}
        <TouchableOpacity
          onPress={() => router.push("/chat")}
          style={[styles.settingsBtn, { backgroundColor: colors.navyLight, borderColor: colors.teal + "44" }]}
        >
          <Feather name="message-square" size={18} color={colors.teal} />
          <Text style={[styles.settingsBtnText, { color: colors.teal }]}>Messages</Text>
          <Feather name="chevron-right" size={16} color={colors.teal + "88"} />
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          onPress={() => {
            Alert.alert("Sign Out", "Are you sure you want to sign out?", [
              { text: "Cancel", style: "cancel" },
              { text: "Sign Out", style: "destructive", onPress: logout },
            ]);
          }}
          style={[styles.logoutBtn, { borderColor: colors.destructive + "44" }]}
        >
          <Feather name="log-out" size={18} color={colors.destructive} />
          <Text style={[styles.logoutText, { color: colors.destructive }]}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  authPrompt: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 16,
  },
  moonDecor: {
    fontSize: 24,
    letterSpacing: 8,
    marginBottom: 8,
  },
  authTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  authSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  signInBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  signInBtnText: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  userName: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  userPhone: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  roleText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  verifiedText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  verifyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 4,
  },
  verifyBtnText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  emptySection: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  browseBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },
  browseBtnText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  settingsBtnText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 14,
    marginTop: 8,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  couponCount: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: "center",
  },
  couponCountText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  editIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
