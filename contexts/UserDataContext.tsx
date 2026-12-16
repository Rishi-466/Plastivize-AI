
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
  isLoggedIn: boolean;
  addScanResult: (classification: PlasticClassification) => number;
  correctScan: (plasticType: string) => void;
  spendEcoPoints: (itemId: string, cost: number) => boolean;
  updateUsername: (newUsername: string) => void;
  login: (username: string) => void;
  logout: () => void;
}

const UserDataContext = createContext<UserDataContextType | undefined>(undefined);

const STORAGE_KEY = 'plastivize_userdata';
// Where a person's points and history wait after they log out.
const savedKey = (username: string) => `${STORAGE_KEY}:${username}`;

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
            const storedData = localStorage.getItem(STORAGE_KEY);
            if (storedData) {
                const parsedData = JSON.parse(storedData);
                if (parsedData.username && parsedData.stats && parsedData.scanHistory !== undefined) {
                    // Ensure activityLog exists for older data structures
                    if (!parsedData.activityLog) {
                        parsedData.activityLog = [];
                    }
                    return parsedData;
                }
            }
            return initialData;
        } catch (error) {
            console.error("Error loading user data from localStorage:", error);
            return initialData;
        }
    });

    useEffect(() => {
        try {
            if (userData.username) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
            } else {
                localStorage.removeItem(STORAGE_KEY);
            }
        } catch (error) {
            console.error("Error saving user data to localStorage:", error);
        }
    }, [userData]);

    const login = (username: string) => {
        try {
            const storedData = localStorage.getItem(savedKey(username));
            if (storedData) {
                setUserData(JSON.parse(storedData));
                return;
            }
        } catch (error) {
            console.error("Error loading saved user data:", error);
        }
        setUserData({
            ...initialData,
            username: username,
        });
    };

    const logout = () => {
        try {
            if (userData.username) localStorage.setItem(savedKey(userData.username), JSON.stringify(userData));
        } catch (error) {
            console.error("Error saving user data before logout:", error);
        }
        setUserData(initialData);
    };

    const updateUsername = (newUsername: string) => {
        if (!newUsername.trim()) return;
        setUserData(prevData => ({
            ...prevData,
            username: newUsername.trim(),
        }));
    };

    const addScanResult = (classification: PlasticClassification): number => {
        const pointsEarned = 10;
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

    const isLoggedIn = !!userData.username;

    return (
        <UserDataContext.Provider value={{ userData, isLoggedIn, addScanResult, correctScan, spendEcoPoints, updateUsername, login, logout }}>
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
