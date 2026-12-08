import { useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { Stack } from "expo-router";
import { useState } from "react";
import {
	AccessibilityInfo,
	FlatList,
	Platform,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	useColorScheme,
	useWindowDimensions,
	View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import { MoreAppsFooter } from "../components/more-apps-footer";
import {
	type EggItem,
	useEggTrackerStorage,
} from "../hooks/useEggTrackerStorage";

const COUNT_ERROR = "Enter a whole number from 1 to 1000.";
const MAX_COUNT = 1000;

export default function App() {
	const tasks = useQuery(api.tasks.get);
	const theme = useColorScheme();
	const isDark = theme === "dark";
	const { count, setCount, eggs, setEggs } = useEggTrackerStorage();
	const [hasCountError, setHasCountError] = useState(false);

	const { width } = useWindowDimensions();
	const { left, right } = useSafeAreaInsets();

	const numColumns = Math.max(1, Math.floor((width - left - right - 32) / 80));

	const toggleEgg = async (id: number) => {
		await Haptics.selectionAsync();
		setEggs((prev) =>
			prev.map((egg) =>
				egg.id === id ? { ...egg, crossed: !egg.crossed } : egg,
			),
		);
	};

	const resetAll = () => {
		setEggs((prev) =>
			prev.map((egg) => ({
				...egg,
				crossed: false,
			})),
		);
	};

	const resetEgg = async (id: number) => {
		await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

		setEggs((prev) =>
			prev.map((egg) => (egg.id === id ? { ...egg, crossed: false } : egg)),
		);
	};

	const createGrid = async () => {
		const input = count.trim();
		const total = Number(input);

		if (!/^[0-9]+$/.test(input) || total < 1 || total > MAX_COUNT) {
			setHasCountError(true);
			if (Platform.OS === "ios") {
				AccessibilityInfo.announceForAccessibility(COUNT_ERROR);
			}
			return;
		}

		setHasCountError(false);
		await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

		const freshGrid: EggItem[] = Array.from({ length: total }, (_, index) => ({
			id: index,
			crossed: false,
		}));

		setEggs(freshGrid);
	};

	const completedCount = eggs?.filter((egg) => egg.crossed)?.length ?? 0;
	const remainingCount = (eggs?.length ?? 9) - completedCount;

	return (
		<SafeAreaView
			style={{
				...styles.container,
				backgroundColor: isDark ? "#121212" : "#fff",
			}}
		>
			<Stack.Screen options={{ title: "Eggsy", headerShown: false }} />
			{tasks?.map(({ _id, text }) => (
				<Text key={_id} style={{ color: isDark ? "#fff" : "#000" }}>
					{text}
				</Text>
			))}
			<Text style={{ ...styles.header, color: isDark ? "#fff" : "#000" }}>
				🥚 Egg Tracker
			</Text>

			<View style={styles.form}>
				<TextInput
					accessibilityLabel="Egg count"
					style={{ ...styles.input, color: isDark ? "#fff" : "#000" }}
					keyboardType="numeric"
					placeholder="Enter number of eggs"
					placeholderTextColor={isDark ? "#fff" : "#000"}
					value={count}
					onChangeText={(value) => {
						setCount(value);
						setHasCountError(false);
					}}
				/>

				{hasCountError && (
					<Text
						accessibilityLiveRegion="polite"
						style={{ color: isDark ? "#fca5a5" : "#b91c1c", marginBottom: 12 }}
					>
						{COUNT_ERROR}
					</Text>
				)}

				<TouchableOpacity style={styles.button} onPress={createGrid}>
					<Text
						style={{ ...styles.buttonText, color: isDark ? "#fff" : "#000" }}
					>
						Create Grid
					</Text>
				</TouchableOpacity>

				<TouchableOpacity style={styles.resetButton} onPress={resetAll}>
					<Text style={{ color: isDark ? "#fff" : "#000" }}>Reset All</Text>
				</TouchableOpacity>
			</View>

			<View style={styles.stats}>
				<Text
					style={{
						color: isDark ? "#fff" : "#000",
					}}
				>
					🥚 Remaining: {remainingCount}
				</Text>

				<Text
					style={{
						color: isDark ? "#fff" : "#000",
					}}
				>
					✓ Completed: {completedCount}
				</Text>
			</View>

			<FlatList
				key={numColumns}
				data={eggs}
				keyExtractor={(item) => item.id.toString()}
				numColumns={numColumns}
				contentContainerStyle={styles.grid}
				ListFooterComponent={<MoreAppsFooter isDark={isDark} />}
				renderItem={({ item }) => (
					<TouchableOpacity
						style={[
							styles.box,
							item.crossed && styles.crossedBox,
							{
								backgroundColor: isDark ? "#222" : "#fafafa",
							},
						]}
						onPress={() => toggleEgg(item.id)}
						onLongPress={() => resetEgg(item.id)}
					>
						<Text
							style={{
								fontSize: 30,
								opacity: item.crossed ? 0.3 : 1,
							}}
						>
							🥚
						</Text>

						{item.crossed && <Text style={styles.checkmark}>✓</Text>}
					</TouchableOpacity>
				)}
			/>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
		padding: 16,
	},

	header: {
		fontSize: 28,
		fontWeight: "700",
		marginBottom: 20,
		textAlign: "center",
	},

	form: {
		marginBottom: 20,
	},

	input: {
		borderWidth: 1,
		borderColor: "#ddd",
		borderRadius: 12,
		paddingHorizontal: 16,
		height: 50,
		marginBottom: 12,
	},

	button: {
		backgroundColor: "#2563eb",
		height: 50,
		borderRadius: 12,
		justifyContent: "center",
		alignItems: "center",
	},

	buttonText: {
		color: "#fff",
		fontWeight: "600",
		fontSize: 16,
	},

	grid: {
		gap: 10,
	},

	box: {
		width: 70,
		height: 70,
		margin: 5,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: "#ddd",
		justifyContent: "center",
		alignItems: "center",
		backgroundColor: "#fafafa",
	},

	crossedBox: {
		backgroundColor: "#f2f2f2",
	},

	emoji: {
		fontSize: 30,
	},

	stats: {
		marginBottom: 16,
		gap: 6,
	},

	resetButton: {
		height: 50,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: "#ddd",
		justifyContent: "center",
		alignItems: "center",
		marginTop: 10,
	},

	checkmark: {
		position: "absolute",
		top: 5,
		right: 8,
		fontSize: 18,
		fontWeight: "bold",
	},
});
