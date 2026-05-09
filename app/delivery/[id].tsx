/**
 * Make Delivery Screen — app/delivery/[id].tsx
 *
 * Sellers use this screen to confirm delivery of a sold animal.
 * Requirements:
 *  - Shows the 24-hour delivery window from order creation
 *  - Requires at least 2 media proof attachments (photo/video)
 *  - Uploads proofs and calls orders.makeDelivery() on submit
 */
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState, useEffect } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { MediaUploader, MediaItem } from "@/components/MediaUploader";
import { orders, animals as animalsApi } from "@/lib/api";

const MIN_PROOF_COUNT = 2;

function formatCountdown(deadlineMs: number): string {
  const remaining = deadlineMs - Date.now();
  if (remaining <= 0) return "Expired";
  const hours = Math.floor(remaining / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m remaining`;
}

export default function MakeDeliveryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id, orderedAt, animalTitle } = useLocalSearchParams<{
    id: string;
    orderedAt?: string;
    animalTitle?: string;
  }>();

  const [media, setMedia] = useState<MediaItem[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [countdown, setCountdown] = useState("");

  const deadlineMs = orderedAt
    ? new Date(orderedAt).getTime() + 24 * 60 * 60 * 1000
    : Date.now() + 24 * 60 * 60 * 1000;

  useEffect(() => {
    setCountdown(formatCountdown(deadlineMs));
    const timer = setInterval(() => {
      setCountdown(formatCountdown(deadlineMs));
    }, 60 * 1000);
    return () => clearInterval(timer);
  }, [deadlineMs]);

  const uploadFn = async (file: { uri: string; name: string; type: string }) => {
    const result = await animalsApi.upload(file);
    return { url: result.url };
  };

  const doneProofs = media.filter((m) => m.status === "done");
  const canSubmit = doneProofs.length >= MIN_PROOF_COUNT;

  const handleSubmit = async () => {
    if (!canSubmit) {
      Alert.alert(
        "Proof Required",
        `Please upload at least ${MIN_PROOF_COUNT} photos or videos as proof of delivery.`,
      );
      return;
    }
    if (!id) return;
    setSubmitting(true);
    try {
      const proofUrls = doneProofs.map((m) => m.uri);
      await orders.makeDelivery(id, proofUrls);
      Alert.alert(
        "Delivery Confirmed",
        "Your delivery has been confirmed and the buyer has been notified.",
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ??
        err?.response?.data?.message ??
        err?.message ??
        "Could not confirm delivery. Please try again.";
      Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const isExpired = deadlineMs - Date.now() <= 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.navy }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 8, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          Make Delivery
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Order Info */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.navyLight, borderColor: colors.border },
          ]}
        >
          <View style={styles.infoRow}>
            <Feather name="package" size={18} color={colors.teal} />
            <Text style={[styles.infoLabel, { color: colors.mutedForeground }]}>
              Animal
            </Text>
            <Text
              style={[styles.infoValue, { color: colors.foreground }]}
              numberOfLines={1}
            >
              {animalTitle ?? `Order #${id}`}
            </Text>
          </View>

          {/* 24-hour countdown */}
          <View
            style={[
              styles.timerRow,
              {
                backgroundColor: isExpired
                  ? colors.destructive + "22"
                  : colors.gold + "18",
                borderColor: isExpired
                  ? colors.destructive + "55"
                  : colors.gold + "55",
              },
            ]}
          >
            <Feather
              name="clock"
              size={16}
              color={isExpired ? colors.destructive : colors.gold}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.timerLabel,
                  { color: isExpired ? colors.destructive : colors.gold },
                ]}
              >
                {isExpired ? "Delivery window expired" : "Delivery deadline"}
              </Text>
              <Text
                style={[
                  styles.timerValue,
                  { color: isExpired ? colors.destructive : colors.foreground },
                ]}
              >
                {countdown}
              </Text>
            </View>
          </View>
        </View>

        {/* Proof upload section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            Delivery Proof
          </Text>
          <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
            Upload at least {MIN_PROOF_COUNT} photos or videos showing the
            animal being delivered to the buyer.
          </Text>

          {/* Media count indicator */}
          <View
            style={[
              styles.countRow,
              {
                backgroundColor: canSubmit
                  ? "#22C55E22"
                  : colors.navyLight,
                borderColor: canSubmit ? "#22C55E66" : colors.border,
              },
            ]}
          >
            <Feather
              name={canSubmit ? "check-circle" : "info"}
              size={15}
              color={canSubmit ? "#22C55E" : colors.mutedForeground}
            />
            <Text
              style={[
                styles.countText,
                { color: canSubmit ? "#22C55E" : colors.mutedForeground },
              ]}
            >
              {doneProofs.length} / {MIN_PROOF_COUNT} proofs uploaded
              {canSubmit ? " — ready to submit" : " minimum"}
            </Text>
          </View>

          <MediaUploader
            value={media}
            onChange={setMedia}
            coverIndex={coverIndex}
            onCoverChange={setCoverIndex}
            uploadFn={uploadFn}
            max={6}
          />
        </View>

        {/* Tips */}
        <View
          style={[
            styles.tipsCard,
            { backgroundColor: colors.navyLight, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.tipsTitle, { color: colors.foreground }]}>
            Tips for good proof
          </Text>
          {[
            "Show the animal clearly at the delivery location",
            "Include a photo with the buyer if possible",
            "Capture the animal's ear tag or identifying features",
          ].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <Feather
                name="check"
                size={13}
                color={colors.teal}
                style={{ marginTop: 1 }}
              />
              <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
                {tip}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Submit button */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.navy,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting || !canSubmit}
          style={[
            styles.submitBtn,
            {
              backgroundColor: canSubmit ? colors.teal : colors.navyMid,
              opacity: submitting ? 0.7 : 1,
            },
          ]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.navy} size="small" />
          ) : (
            <>
              <Feather
                name="truck"
                size={18}
                color={canSubmit ? colors.navy : colors.mutedForeground}
              />
              <Text
                style={[
                  styles.submitText,
                  {
                    color: canSubmit ? colors.navy : colors.mutedForeground,
                  },
                ]}
              >
                {canSubmit
                  ? "Confirm Delivery"
                  : `Add ${MIN_PROOF_COUNT - doneProofs.length} more proof${MIN_PROOF_COUNT - doneProofs.length !== 1 ? "s" : ""}`}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  content: { padding: 16, gap: 20 },

  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  infoValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    textAlign: "right",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  timerLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  timerValue: { fontSize: 15, fontFamily: "Inter_700Bold", marginTop: 2 },

  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sectionSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  countRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  countText: { fontSize: 13, fontFamily: "Inter_500Medium" },

  tipsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  tipsTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  tipRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  tipText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },

  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
  },
  submitText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
