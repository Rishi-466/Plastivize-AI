
import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import type { UserData, Achievement, UserStats, PlasticClassification, ScanHistoryItem, ActivityLogItem } from '../types';
import { marketplaceItems } from '../components/data/marketplaceItems';
import { co2SavedPerItemKg, toResinCode } from '../data/resins';

export const ALL_ACHIEVEMENTS: Achievement[] = [
    { id: 'scan1', name: 'First Scan', description: 'Scan your first item.', icon: '🌱', threshold: 1 },
    { id: 'scan10', name: 'Recycle Starter', description: 'Scan 10 items.', icon: '♻️', threshold: 10 },
    { id: 'scan50', name: 'Eco Warrior', description: 'Scan 50 items.', icon: '🛡️', threshold: 50 },
];

const initialStats: UserStats = {
    itemsScanned: 0,
    co2Saved: 0,
    ecoPoints: 0,
};

const initialData: UserData = {
    stats: initialStats,
    unlockedAchievements: [],
    username: null,
    scanHistory: [],
    unlockedMarketplaceItems: [],
    activityLog: [],
};

interface UserDataContextType {
  userData: UserData;
  addScanResult: (classification: PlasticClassification) => number;
  correctScan: (plasticType: string) => void;
  spendEcoPoints: (itemId: string, cost: number) => boolean;
  resetUserData: () => void;
}

const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

export const STORAGE_KEY = 'plastivize_userdata';
export const POINTS_PER_SCAN = 10;

/** Merge saved progress into one guest record (sum the counts, keep every scan, badge and unlocked item). */
export function mergeUserData(records: UserData[]): UserData {
    const all = records.filter(r => r && r.stats && Array.isArray(r.scanHistory));
    if (all.length === 0) return initialData;
    const uniq = (xs: string[]) => [...new Set(xs)];
    return {
        username: null,
        stats: {
            itemsScanned: all.reduce((a, r) => a + (r.stats.itemsScanned || 0), 0),
            co2Saved: all.reduce((a, r) => a + (r.stats.co2Saved || 0), 0),
            ecoPoints: all.reduce((a, r) => a + (r.stats.ecoPoints || 0), 0),
        },
        unlockedAchievements: uniq(all.flatMap(r => r.unlockedAchievements ?? [])),
        unlockedMarketplaceItems: uniq(all.flatMap(r => r.unlockedMarketplaceItems ?? [])),
        scanHistory: all.flatMap(r => r.scanHistory).sort((a, b) => a.date.localeCompare(b.date)),
        activityLog: all.flatMap(r => r.activityLog ?? []).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20),
    };
}

/**
 * Plastivize used to have a demo sign-in that kept each name's progress under `plastivize_userdata:<name>` and only
 * saved the signed-in person's data under `plastivize_userdata`. There are no accounts now: everything found is merged
 * into one guest record under `plastivize_userdata`, and the old per-name copies are removed.
 */
export function loadGuestData(storage: Storage): UserData {
    const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)!).filter(k => k === STORAGE_KEY || k.startsWith(`${STORAGE_KEY}:`));
    const records = keys.flatMap(k => { try { return [JSON.parse(storage.getItem(k)!)]; } catch { return []; } });
    const data = mergeUserData(records);
    if (keys.some(k => k !== STORAGE_KEY)) {
        storage.setItem(STORAGE_KEY, JSON.stringify(data));
        keys.filter(k => k !== STORAGE_KEY).forEach(k => storage.removeItem(k));
    }
    return data;
}

/** The person said what the last scanned item really is: the history and the CO₂ total follow their answer. */
export function correctLastScan(data: UserData, plasticType: string): UserData {
    const last = data.scanHistory[data.scanHistory.length - 1];
    if (!last) return data;
    const co2Saved = co2SavedPerItemKg(toResinCode(plasticType) ?? 'Other');
    const fixed: ScanHistoryItem = { ...last, plasticType: plasticType.split(' ')[0].replace('(', ''), co2Saved };
    const logged = data.activityLog.findIndex(a => a.type === 'scan');
    return {
        ...data,
        stats: { ...data.stats, co2Saved: Math.max(0, data.stats.co2Saved - last.co2Saved + co2Saved) },
        scanHistory: [...data.scanHistory.slice(0, -1), fixed],
        activityLog: data.activityLog.map((a, i) => (i === logged ? scanActivityFor(fixed) : a)),
    };
}

const scanActivityFor = (scan: ScanHistoryItem): ActivityLogItem => ({
    type: 'scan',
    date: scan.date,
    title: `Scanned a ${scan.plasticType} item`,
    description: `+${scan.ecoPoints} Eco-Points, about ${scan.co2Saved.toFixed(2)}kg CO₂ saved if recycled`
});

export const UserDataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [userData, setUserData] = useState<UserData>(() => {
        try {
            return loadGuestData(localStorage);
        } catch (error) {
            console.error("Error loading saved progress:", error);
            return initialData;
        }
    });

    useEffect(() => {
        try {
            // Nothing to keep until the first scan (and nothing after "Delete everything").
            if (userData === initialData) localStorage.removeItem(STORAGE_KEY);
            else localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
        } catch (error) {
            console.error("Error saving progress:", error);
        }
    }, [userData]);

    const resetUserData = () => setUserData(initialData);

    const addScanResult = (classification: PlasticClassification): number => {
        // For fun: a fixed number per scan. The app cannot see whether the item was recycled.
        const pointsEarned = POINTS_PER_SCAN;
        // Estimate: a typical item of this plastic recycled instead of landfilled (published item weight x US EPA WARM
        // factor, see data/resins.ts). 0 for plastics WARM has no recycling figure for.
        const co2SavedPerItem = co2SavedPerItemKg(toResinCode(classification.plasticType) ?? 'Other');

        const newScan: ScanHistoryItem = {
            date: new Date().toISOString(),
            plasticType: classification.plasticType.split(' ')[0].replace('(', ''),
            co2Saved: co2SavedPerItem,
            ecoPoints: pointsEarned
        };

        const scanActivity = scanActivityFor(newScan);

        setUserData(prevData => {
            const newStats: UserStats = {
                ...prevData.stats,
                itemsScanned: prevData.stats.itemsScanned + 1,
                ecoPoints: prevData.stats.ecoPoints + pointsEarned,
                co2Saved: prevData.stats.co2Saved + co2SavedPerItem,
            };

            let newActivityLog = [scanActivity, ...prevData.activityLog];

            const newlyUnlockedAchievements = ALL_ACHIEVEMENTS.filter(ach => 
                newStats.itemsScanned >= ach.threshold && !prevData.unlockedAchievements.includes(ach.id)
            );
            
            if (newlyUnlockedAchievements.length > 0) {
                newlyUnlockedAchievements.forEach(ach => {
                    newActivityLog.unshift({
                        type: 'achievement',
                        date: new Date().toISOString(),
                        title: 'Achievement Unlocked!',
                        description: `You earned the "${ach.name}" badge.`
                    });
                });
            }

            const unlockedAchievementIds = newlyUnlockedAchievements.map(ach => ach.id);
            
            return {
                ...prevData,
                stats: newStats,
                unlockedAchievements: [...prevData.unlockedAchievements, ...unlockedAchievementIds],
                scanHistory: [...prevData.scanHistory, newScan],
                activityLog: newActivityLog.slice(0, 20),
            };
        });

        return pointsEarned;
    };
    
    const correctScan = (plasticType: string) => setUserData(prevData => correctLastScan(prevData, plasticType));

    const spendEcoPoints = (itemId: string, cost: number): boolean => {
        const itemToUnlock = marketplaceItems.find(item => item.id === itemId);
        if (!itemToUnlock || userData.stats.ecoPoints < cost) {
            return false;
        }

        setUserData(prevData => {
             if (prevData.stats.ecoPoints < cost) return prevData;
             
             const newActivity: ActivityLogItem = {
                type: 'marketplace',
                date: new Date().toISOString(),
                title: 'Marketplace Unlock',
                description: `You unlocked "${itemToUnlock.title}" for ${cost} points.`
             };

             return {
                ...prevData,
                stats: {
                    ...prevData.stats,
                    ecoPoints: prevData.stats.ecoPoints - cost
                },
                unlockedMarketplaceItems: [...prevData.unlockedMarketplaceItems, itemId],
                activityLog: [newActivity, ...prevData.activityLog].slice(0, 20)
             }
        });
        return true;
    };

    return (
        <UserDataContext.Provider value={{ userData, addScanResult, correctScan, spendEcoPoints, resetUserData }}>
        {children}
        </UserDataContext.Provider>
    );
};

export const useUserData = (): UserDataContextType => {
  const context = useContext(UserDataContext);
  if (!context) {
    throw new Error('useUserData must be used within a UserDataProvider');
  }
  return context;
};
