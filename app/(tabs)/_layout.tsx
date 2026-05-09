import { Feather, MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View, Text } from "react-native";
import { useColors } from "@/hooks/useColors";
import { useT, useLang } from "@/lib/i18n";
import { useOrdersBadge } from "@/hooks/useOrdersBadge";
import { useInboxBadge } from "@/hooks/useInboxBadge";

export default function TabLayout() {
  const colors = useColors();
  const t = useT();
  const lang = useLang();
  const tabLabelFont = lang === "ur" ? "NotoNastaliqUrdu_400Regular" : "Inter_500Medium";
  const ordersBadge = useOrdersBadge();
  const inboxBadge = useInboxBadge();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.mutedForeground,
        headerShown: false,
        tabBarStyle: {
          position: "absolute",
          backgroundColor: colors.navyLight,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          elevation: 8,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          height: Platform.OS === "web" ? 84 : 64,
          paddingBottom: Platform.OS === "web" ? 24 : 10,
        },
        tabBarBackground: () => (
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: colors.navyLight },
            ]}
          />
        ),
        tabBarLabelStyle: {
          fontSize: lang === "ur" ? 12 : 11,
          fontFamily: tabLabelFont,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tab.home"),
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="listings"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="track"
        options={{
          title: t("tab.track"),
          tabBarIcon: ({ color }) => (
            <Feather name="navigation" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="boli"
        options={{
          title: t("tab.boli"),
          tabBarIcon: ({ color, focused }) => (
            <MaterialIcons
              name="campaign"
              size={26}
              color={focused ? colors.gold : color}
            />
          ),
          tabBarActiveTintColor: colors.gold,
        }}
      />
      {/* Karwan — hidden from nav but kept so deep links still work */}
      <Tabs.Screen
        name="karwan"
        options={{
          href: null,
        }}
      />
      {/* Tasbih — hidden from nav */}
      <Tabs.Screen
        name="tasbih"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: t("tab.orders"),
          tabBarIcon: ({ color }) => (
            <View>
              <Feather name="package" size={22} color={color} />
              {ordersBadge > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -3,
                    right: -6,
                    backgroundColor: "#EF4444",
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                    borderWidth: 1.5,
                    borderColor: colors.navyLight,
                  }}
                >
                  <Text style={{ fontSize: 9, fontFamily: "Inter_700Bold", color: "#fff" }}>
                    {ordersBadge > 9 ? "9+" : ordersBadge}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="inbox"
        options={{
          title: t("tab.inbox"),
          tabBarIcon: ({ color }) => (
            <View>
              <Feather name="message-circle" size={22} color={color} />
              {inboxBadge > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -2,
                    right: -4,
                    backgroundColor: colors.gold,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    alignItems: "center",
                    justifyContent: "center",
                    paddingHorizontal: 3,
                    borderWidth: 1.5,
                    borderColor: colors.navyLight,
                  }}
                >
                  <Text style={{ fontSize: 9, fontFamily: "Inter_700Bold", color: colors.navy }}>
                    {inboxBadge > 9 ? "9+" : inboxBadge}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tab.profile"),
          tabBarIcon: ({ color }) => (
            <Feather name="user" size={22} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
