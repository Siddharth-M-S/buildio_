import { Link } from "expo-router";
import { Image } from "expo-image";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { BUILDIO_APPS } from "@workspace/ui/apps";

type MoreAppsFooterProps = { isDark: boolean };

// React Native Web's Pressable forwards anchor attributes through hrefAttrs.
const webLinkProps =
  Platform.OS === "web"
    ? { hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } }
    : {};

export function MoreAppsFooter({ isDark }: MoreAppsFooterProps) {
  const hub = BUILDIO_APPS.find((app) => app.slug === "web");
  const apps = BUILDIO_APPS.filter(
    (app) => app.slug !== "web" && app.slug !== "eggsy",
  );
  const color = isDark ? "#a3a3a3" : "#737373";
  const borderColor = isDark ? "#404040" : "#e5e5e5";

  if (!hub) return null;

  return (
    <View style={[styles.container, { borderColor }]}>
      <Link href={hub.url} asChild>
        <Pressable
          {...webLinkProps}
          accessibilityRole="link"
          style={styles.hubLink}
        >
          {hub.icon && (
            <Image
              accessible={false}
              source={hub.icon}
              style={styles.hubIcon}
            />
          )}
          <Text style={[styles.hubText, { color }]}>More from {hub.name}</Text>
        </Pressable>
      </Link>
      <View style={styles.apps}>
        {apps.map((app) => (
          <Link key={app.slug} href={app.url} asChild>
            <Pressable
              {...webLinkProps}
              accessibilityRole="link"
              style={[styles.pill, { borderColor }]}
            >
              {app.icon && (
                <Image
                  accessible={false}
                  source={app.icon}
                  style={styles.appIcon}
                />
              )}
              <Text style={[styles.appText, { color }]}>
                {app.name}
                {app.note === "source" ? " · Source" : ""}
              </Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 12,
    marginTop: 24,
    paddingBottom: 20,
    paddingTop: 20,
  },
  hubLink: { alignItems: "center", flexDirection: "row", padding: 4 },
  hubText: { fontSize: 14, fontWeight: "500" },
  apps: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "center",
  },
  pill: {
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  appText: { fontSize: 12 },
  hubIcon: { height: 18, marginRight: 6, width: 18 },
  appIcon: { height: 16, marginRight: 5, width: 16 },
});
