import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

const STORAGE_KEY = "egg_tracker_data";

export type EggItem = {
	id: number;
	crossed: boolean;
};

const EMPTY_EGGS: EggItem[] = [];

type StoredData = {
	count: number;
	eggs: EggItem[];
};

export function useEggTrackerStorage() {
	const [count, setCount] = useState("");
	const [eggs, setEggs] = useState(EMPTY_EGGS);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		let cancelled = false;

		async function loadData() {
			try {
				const stored = await AsyncStorage.getItem(STORAGE_KEY);

				if (stored && !cancelled) {
					const parsed: StoredData = JSON.parse(stored);
					setEggs(parsed.eggs);
					setCount(String(parsed.count ?? ""));
				}
			} catch (error) {
				console.error(error);
			} finally {
				if (!cancelled) setLoaded(true);
			}
		}

		void loadData();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (!loaded || eggs === EMPTY_EGGS) return;

		async function saveData() {
			try {
				await AsyncStorage.setItem(
					STORAGE_KEY,
					JSON.stringify({ count: eggs.length, eggs }),
				);
			} catch (error) {
				console.error(error);
			}
		}

		void saveData();
	}, [eggs, loaded]);

	return { count, setCount, eggs, setEggs };
}
