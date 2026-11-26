import Constants from "expo-constants";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { AppCard, Badge, Button, Input } from "@/components/design-system";
import { useResolvedPalette } from "@/theme/useResolvedPalette";
import { checkA2uiHealth, getA2uiMeta, sendA2uiPrompt, type A2uiEvent } from "./client";

const DEFAULT_URL =
  (Constants.expoConfig?.extra?.a2uiApiUrl as string | undefined) ?? "http://10.0.2.2:8080";
const MOBILE_SESSION_ID = `mobile-${Math.random().toString(36).slice(2)}`;

/** Protocol-level A2UI connection. The key stays in memory and is never persisted. */
export function A2uiScreen() {
  const palette = useResolvedPalette();
  const [baseUrl, setBaseUrl] = useState(DEFAULT_URL);
  const [apiKey, setApiKey] = useState("");
  const [message, setMessage] = useState("A weekend in Lisbon from JFK in May, two of us");
  const [status, setStatus] = useState<"idle" | "checking" | "ready" | "error">("idle");
  const [catalogId, setCatalogId] = useState<string | null>(null);
  const [events, setEvents] = useState<A2uiEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const sessionId = MOBILE_SESSION_ID;

  const check = async () => {
    setStatus("checking");
    setError(null);
    try {
      const healthy = await checkA2uiHealth(baseUrl);
      if (!healthy) throw new Error("Health check failed");
      const meta = await getA2uiMeta(baseUrl);
      setCatalogId(meta.catalogId);
      setStatus("ready");
    } catch (cause) {
      setStatus("error");
      setError(cause instanceof Error ? cause.message : "Could not reach the A2UI server.");
    }
  };

  const send = async () => {
    if (!catalogId) {
      setError("Check the connection first.");
      return;
    }
    if (!apiKey.trim()) {
      setError("A Gemini API key is required by the A2UI server.");
      return;
    }
    setError(null);
    try {
      const result = await sendA2uiPrompt({
        baseUrl,
        apiKey: apiKey.trim(),
        catalogId,
        message,
        sessionId,
      });
      setEvents(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "A2UI request failed.");
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="gap-4 px-4 py-4">
      <AppCard className="gap-3">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-card-title font-bold text-foreground">A2UI connection</Text>
          <Badge label={status} tone={status === "ready" ? "success" : status === "error" ? "danger" : "neutral"} />
        </View>
        <Input label="A2UI server" value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" autoCorrect={false} />
        <Input
          label="Gemini API key"
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="Pasted locally, never stored"
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Button label="Check connection" variant="secondary" onPress={() => void check()} block />
        {catalogId ? (
          <Text className="text-caption text-muted-foreground" numberOfLines={2}>
            Catalog: {catalogId}
          </Text>
        ) : null}
      </AppCard>

      <AppCard className="gap-3">
        <Input label="Prompt" value={message} onChangeText={setMessage} multiline />
        <Button label="Send to agent" onPress={() => void send()} block />
        {error ? <Text className="text-caption text-danger">{error}</Text> : null}
      </AppCard>

      <View className="gap-2">
        <Text className="text-label font-bold uppercase tracking-wide text-muted-foreground">
          A2UI events ({events.length})
        </Text>
        {events.length === 0 ? (
          <AppCard>
            <Text className="text-body text-muted-foreground">
              No events yet. Check the connection, then send a prompt. This screen shows the protocol stream; a full
              renderer is needed to draw the surfaces as native widgets.
            </Text>
          </AppCard>
        ) : (
          events.map((event, index) => (
            <AppCard key={`${event.type}-${index}`}>
              <Text className="text-label font-bold text-foreground">{event.type}</Text>
              <Text className="mt-1 text-caption text-muted-foreground" selectable>
                {JSON.stringify(event)}
              </Text>
            </AppCard>
          ))
        )}
        <Text className="text-caption" style={{ color: palette.mutedForeground }}>
          The key is only held in memory for this screen and is never logged or committed.
        </Text>
      </View>
    </ScrollView>
  );
}
