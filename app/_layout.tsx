import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { NotoNastaliqUrdu_400Regular } from "@expo-google-fonts/noto-nastaliq-urdu";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Platform, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Explicitly require vector icon fonts so they bundle correctly for Android
const FeatherFont = require("@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/Feather.ttf");
const MaterialFont = require("@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialIcons.ttf");

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AppProvider } from "@/contexts/AppContext";
import { BoliProvider } from "@/contexts/BoliContext";
import { KarwanProvider } from "@/contexts/KarwanContext";
import { LocationProvider } from "@/contexts/LocationContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { addNotificationListener } from "@/lib/notifications";
import { VideoSplash } from "@/components/VideoSplash";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="auth/login"
        options={{ headerShown: false, animation: "fade" }}
      />
      <Stack.Screen
        name="animal/[id]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="boli/[id]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="boli/create"
        options={{ headerShown: false, animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="seller/[id]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="seller/settings"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      {/* wallet/index — file kept, hidden from nav */}
      <Stack.Screen
        name="wallet/index"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="karwan/[id]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="wishlist"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="sell"
        options={{ headerShown: false, animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="auth/language-select"
        options={{ headerShown: false, animation: "fade" }}
      />
      <Stack.Screen
        name="my-ads/index"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="my-ads/create"
        options={{ headerShown: false, animation: "slide_from_bottom" }}
      />
      <Stack.Screen
        name="chat/index"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="chat/[id]"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="notifications"
        options={{ headerShown: false, animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="delivery/[id]"
        options={{ headerShown: false, animation: "slide_from_bottom" }}
      />
    </Stack>
  );
}

type ToastData = {
  title: string;
  body: string;
  type: string;
  roomId?: string;
  boliId?: string;
};

function InAppToast({
  toast,
  onDismiss,
  onPress,
}: {
  toast: ToastData | null;
  onDismiss: () => void;
  onPress: () => void;
}) {
  const insets = useSafeAreaInsets();
  const slideY = useRef(new Animated.Value(-120)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (toast) {
      Animated.spring(slideY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 80,
        friction: 10,
      }).start();
      timerRef.current = setTimeout(() => {
        Animated.timing(slideY, {
          toValue: -120,
          duration: 300,
          useNativeDriver: true,
        }).start(onDismiss);
      }, 4000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast]);

  if (!toast) return null;

  const iconMap: Record<string, string> = {
    chat: "💬",
    new_bid: "🔨",
    outbid: "⚡",
    new_order: "📦",
    order: "📦",
    delivery: "🚚",
  };
  const icon = iconMap[toast.type] ?? "🔔";

  return (
    <Animated.View
      style={{
        position: "absolute",
        top: insets.top + 8,
        left: 16,
        right: 16,
        zIndex: 9999,
        transform: [{ translateY: slideY }],
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => {
          if (timerRef.current) clearTimeout(timerRef.current);
          Animated.timing(slideY, {
            toValue: -120,
            duration: 250,
            useNativeDriver: true,
          }).start(onDismiss);
          onPress();
        }}
        style={{
          backgroundColor: "#1A2535",
          borderRadius: 16,
          padding: 14,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.35,
          shadowRadius: 12,
          elevation: 12,
          borderWidth: 1,
          borderColor: "#2A3A50",
        }}
      >
        <Text style={{ fontSize: 24 }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 14,
              fontFamily: "Inter_600SemiBold",
              marginBottom: 2,
            }}
            numberOfLines={1}
          >
            {toast.title}
          </Text>
          <Text
            style={{
              color: "#8A9BAD",
              fontSize: 12,
              fontFamily: "Inter_400Regular",
            }}
            numberOfLines={2}
          >
            {toast.body}
          </Text>
        </View>
        <TouchableOpacity
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            Animated.timing(slideY, {
              toValue: -120,
              duration: 250,
              useNativeDriver: true,
            }).start(onDismiss);
          }}
        >
          <Text style={{ color: "#8A9BAD", fontSize: 18, lineHeight: 20 }}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

function AppContent() {
  const router = useRouter();
  const [activeToast, setActiveToast] = useState<ToastData | null>(null);

  const handleNotificationPress = () => {
    if (!activeToast) return;
    const { type, roomId, boliId } = activeToast;
    if (type === "chat" && roomId) {
      router.push({ pathname: "/chat/[id]", params: { id: roomId } });
    } else if ((type === "new_bid" || type === "outbid") && boliId) {
      router.push({ pathname: "/boli/[id]", params: { id: boliId } });
    } else if (type === "new_order" || type === "order" || type === "delivery") {
      router.push("/(tabs)/orders" as any);
    }
  };

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = addNotificationListener(
        (n) => {
          const data = n.request.content.data as any;
          if (Platform.OS !== "web" && data?.type === "chat") {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          }
          setActiveToast({
            title: n.request.content.title ?? "Qurbani Market",
            body: n.request.content.body ?? "",
            type: data?.type ?? "general",
            roomId: data?.room_id ? String(data.room_id) : undefined,
            boliId: data?.boli_id ? String(data.boli_id) : undefined,
          });
        },
        (response) => {
          const data = response.notification.request.content.data as any;
          if (data?.type === "chat" && data?.room_id) {
            router.push({
              pathname: "/chat/[id]",
              params: { id: String(data.room_id) },
            });
          } else if (
            (data?.type === "new_bid" || data?.type === "outbid") &&
            data?.boli_id
          ) {
            router.push({
              pathname: "/boli/[id]",
              params: { id: String(data.boli_id) },
            });
          } else if (
            data?.type === "new_order" ||
            data?.type === "order" ||
            data?.type === "delivery"
          ) {
            router.push("/(tabs)/orders" as any);
          }
        }
      );
    } catch (e) {
      console.warn("[Push] Notification listener setup failed (Expo Go?):", e);
    }
    return () => unsubscribe?.();
  }, [router]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <RootLayoutNav />
      <InAppToast
        toast={activeToast}
        onDismiss={() => setActiveToast(null)}
        onPress={handleNotificationPress}
      />
    </GestureHandlerRootView>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    NotoNastaliqUrdu_400Regular,
    // Explicitly bundle icon fonts for native (Android/iOS) so Expo Go
    // registers them correctly. Skipped on web where CSS handles fonts.
    ...(Platform.OS !== "web"
      ? { Feather: FeatherFont, MaterialIcons: MaterialFont }
      : {}),
  });

  // Show the video splash on every platform — including web — so the
  // user sees one continuous splash experience.
  const [showVideo, setShowVideo] = useState(true);

  // Failsafe: never block longer than 2.5s on font loading. Some networks
  // slow Google Fonts enough that fontfaceobserver throws a "timeout
  // exceeded" rejection — we treat that as graceful and render anyway.
  const [forceShow, setForceShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setForceShow(true), 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (fontsLoaded || fontError || forceShow) {
      if (fontError) {
        console.warn("[Fonts] Load error (continuing with fallback):", fontError);
      }
      // Keep native splash screen until fonts are ready and video is about to start
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, forceShow]);

  // Globally swallow the fontfaceobserver "ms timeout exceeded" rejection
  // so it doesn't trigger the red-box error overlay on web. No-op on native
  // (window.addEventListener doesn't exist on React Native).
  useEffect(() => {
    if (Platform.OS !== "web") return;
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    const handler = (e: PromiseRejectionEvent) => {
      const msg = String(e?.reason?.message ?? e?.reason ?? "");
      if (/timeout exceeded/i.test(msg)) {
        e.preventDefault();
      }
    };
    window.addEventListener("unhandledrejection", handler);
    return () => window.removeEventListener("unhandledrejection", handler);
  }, []);

  if (!fontsLoaded && !fontError && !forceShow) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AppProvider>
              <LocationProvider>
                <KarwanProvider>
                  <BoliProvider>
                    {showVideo ? (
                      <VideoSplash onFinish={() => setShowVideo(false)} />
                    ) : (
                      <AppContent />
                    )}
                  </BoliProvider>
                </KarwanProvider>
              </LocationProvider>
            </AppProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
