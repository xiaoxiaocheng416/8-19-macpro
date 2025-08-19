import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, differenceInDays, differenceInHours } from 'date-fns';
// @ts-ignore - JavaScript module
import { 
  calculateConcentration,
  calculateRemainingMg,
  getPhase,
  getPhaseColor,
  getDescription,
  timeUntilNextInjection 
} from '../utils/concentration-algorithm';

export interface Injection {
  id: string;
  date: Date;
  medication: 'Ozempic' | 'Mounjaro';
  dose: number;
  site: 'leftThigh' | 'rightThigh' | 'leftAbdomen' | 'rightAbdomen' | 'leftArm' | 'rightArm';
}

export interface WeightRecord {
  id: string;
  date: Date;
  weight: number;
  timestamp: number; // 添加精确时间戳用于排序
}

export interface MoodRecord {
  id: string;
  date: Date;
  mood: 'great' | 'good' | 'okay' | 'tired' | 'bad';
}

export interface SideEffect {
  id: string;
  date: Date;
  symptoms: Array<'nausea' | 'fatigue' | 'constipation' | 'headache' | 'none'>;
  severity: 'mild' | 'moderate' | 'severe';
  notes?: string;
}

// 新增：整合的心情和副作用记录
export interface DailyMoodAndSideEffects {
  id: string;
  date: Date;
  timestamp: number;
  mood: 'terrible' | 'poor' | 'okay' | 'good' | 'excellent';
  emoji: '😭' | '😞' | '😐' | '🙂' | '😄';
  symptoms: string[]; // 支持自定义症状，改为string数组
  severity: 'mild' | 'moderate' | 'severe' | null; // null when no symptoms
  notes?: string; // for additional notes
}


// 营养记录接口
export interface NutritionRecord {
  id: string;
  date: Date;
  timestamp: number;
  protein: number;    // 蛋白质 (克)
  carbs: number;      // 碳水化合物 (克)
  fat: number;        // 脂肪 (克)
  calories: number;   // 总卡路里
  water: number;      // 水分摄入 (毫升)
  notes?: string;     // 备注
}

interface User {
  name: string;
  startDate: Date;
  startWeight: number;
  currentWeight: number;
  goalWeight?: number;
  medication: 'Ozempic' | 'Mounjaro';
  currentDose: number;
  injectionInterval: number;
  customSymptoms?: string[]; // 个人自定义副作用列表
  customizedSideEffects?: string[]; // 用户选择显示在主界面的副作用列表
  // 营养目标设置 (一次性设置，类似身高体重)
  nutritionGoals?: {
    dailyProtein: number;    // 每日蛋白质目标 (克)
    dailyCarbs: number;      // 每日碳水目标 (克)
    dailyFat: number;        // 每日脂肪目标 (克)
    dailyCalories: number;   // 每日卡路里目标
    dailyWater: number;      // 每日水分目标 (毫升)
  };
}

interface AppState {
  user: User | null;
  injections: Injection[];
  weightRecords: WeightRecord[];
  moodRecords: MoodRecord[];
  sideEffects: SideEffect[];
  dailyMoodAndSideEffects: DailyMoodAndSideEffects[]; // 新增：整合的心情和副作用记录
  nutritionRecords: NutritionRecord[]; // 新增：营养记录
  selectedDate: Date;
  isLoading: boolean;
  
  initialize: () => Promise<void>;
  saveToStorage: () => Promise<void>;
  updateUser: (user: Partial<User>) => Promise<void>;
  addInjection: (injection: Omit<Injection, 'id'>) => Promise<void>;
  updateInjection: (id: string, updates: Partial<Omit<Injection, 'id'>>) => Promise<void>;
  deleteInjection: (id: string) => Promise<void>;
  addWeightRecord: (weight: number, date?: Date) => Promise<void>;
  updateWeightRecord: (id: string, weight: number, date: Date) => Promise<void>;
  deleteWeightRecord: (id: string) => Promise<void>;
  deleteMultipleWeightRecords: (ids: string[]) => Promise<void>;
  addMoodRecord: (mood: MoodRecord['mood'], date?: Date) => Promise<void>;
  addSideEffect: (symptoms: SideEffect['symptoms'], severity: SideEffect['severity'], notes?: string, date?: Date) => Promise<void>;
  // 新增：整合的心情和副作用方法
  addMoodAndSideEffect: (mood: DailyMoodAndSideEffects['mood'], symptoms: string[], severity: DailyMoodAndSideEffects['severity'], notes?: string, date?: Date) => Promise<void>;
  getMoodAndSideEffectForDate: (date: Date) => DailyMoodAndSideEffects | null;
  updateMoodAndSideEffect: (id: string, updates: Partial<Omit<DailyMoodAndSideEffects, 'id'>>) => Promise<void>;
  deleteMoodAndSideEffect: (id: string) => Promise<void>;
  // 个人自定义副作用管理
  addCustomSymptom: (symptom: string) => Promise<void>;
  removeCustomSymptom: (symptom: string) => Promise<void>;
  getCustomSymptoms: () => string[];
  // 营养记录管理
  addNutritionRecord: (protein: number, carbs: number, fat: number, calories: number, water: number, notes?: string, date?: Date) => Promise<void>;
  updateNutritionRecord: (id: string, updates: Partial<Omit<NutritionRecord, 'id'>>) => Promise<void>;
  deleteNutritionRecord: (id: string) => Promise<void>;
  getNutritionForDate: (date: Date) => NutritionRecord | null;
  getSideEffectForDate: (date: Date) => SideEffect | null;
  getMoodForDate: (date: Date) => MoodRecord | null;
  getWeightForDate: (date: Date) => WeightRecord | null;
  getConcentrationForDate: (date: Date) => number;
  getRemainingMgForDate: (date: Date) => number;
  getTotalInjectedMg: (upToDate?: Date) => number;
  getCurrentMgAndPercentage: () => { remainingMg: number; percentage: number };
  setSelectedDate: (date: Date) => void;
  // 🗑️ 已移除setSelectedDateWithSource - 不再使用协调器
  getLastInjection: () => Injection | null;
  getNextInjectionDate: () => Date | null;
  getNextInjectionSite: () => Injection['site'];
  getCurrentConcentration: () => number;
  getConcentrationPhase: () => string;
  getConcentrationColor: () => string;
  getJourneyDays: (upToDate?: Date) => number;
  getTotalWeightLost: (upToDate?: Date) => number;
  getStartWeight: () => number | null;
  selectDisplayWeightLbByDate: (date: Date) => number | null;
  selectWeightSparklineData: (fromDate: Date, toDate: Date) => Array<{dateISO: string, value: number | null}>;
  exportBackup: () => Promise<string>;
  importBackup: (data: string) => Promise<void>;
}

const STORAGE_KEY = 'glp1-tracker-data';

export const useStore = create<AppState>((set, get) => ({
  user: null,
  injections: [],
  weightRecords: [],
  moodRecords: [],
  sideEffects: [],
  dailyMoodAndSideEffects: [], // 新增：初始化整合数据数组
  nutritionRecords: [], // 新增：初始化营养记录数组
  selectedDate: new Date(),
  isLoading: true,

  initialize: async () => {
    try {
      // Start loading immediately
      set({ isLoading: true });
      
      // Use requestAnimationFrame to avoid blocking the main thread
      await new Promise(resolve => requestAnimationFrame(resolve));
      
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      
      if (data) {
        // Parse data in chunks to avoid blocking
        await new Promise(resolve => requestAnimationFrame(resolve));
        const parsed = JSON.parse(data);
        
        // Process user data first (most critical)
        if (parsed.user) {
          const weightRecords = (parsed.weightRecords || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          }));
          
          // Sort weight records by date (oldest first)
          const sortedRecords = [...weightRecords].sort((a, b) => 
            new Date(a.date).getTime() - new Date(b.date).getTime()
          );
          
          // Clean up startWeight if it's 200 and we have actual records
          if (parsed.user.startWeight === 200 && sortedRecords.length > 0) {
            parsed.user.startWeight = sortedRecords[0].weight;
          }
          
          // Clean up currentWeight if it's 200 and we have actual records
          if (parsed.user.currentWeight === 200 && sortedRecords.length > 0) {
            // Use the most recent weight
            parsed.user.currentWeight = sortedRecords[sortedRecords.length - 1].weight;
          }
          
          // Set user data immediately for faster initial render
          set({
            user: {
              ...parsed.user,
              startDate: new Date(parsed.user.startDate),
            },
          });
        }
        
        // Load recent data first (last 7 days)
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        
        // Process recent injections
        const injections = (parsed.injections || []).map((inj: any) => ({
          ...inj,
          date: new Date(inj.date),
        }));
        const recentInjections = injections.filter((inj: Injection) => 
          inj.date > sevenDaysAgo
        );
        
        // Process recent weight records
        const weightRecords = (parsed.weightRecords || []).map((rec: any) => ({
          ...rec,
          date: new Date(rec.date),
          timestamp: rec.timestamp || new Date(rec.date).getTime(), // 兼容旧数据
        }));
        const recentWeights = weightRecords.filter((rec: WeightRecord) => 
          rec.date > sevenDaysAgo
        );
        
        // Set recent data for immediate use
        set({
          injections: recentInjections,
          weightRecords: recentWeights,
          isLoading: false,
        });
        
        // Load remaining data in background
        requestAnimationFrame(() => {
          set({
            injections: injections,
            weightRecords: (parsed.weightRecords || []).map((rec: any) => ({
              ...rec,
              date: new Date(rec.date),
              timestamp: rec.timestamp || new Date(rec.date).getTime(), // 兼容旧数据
            })),
            moodRecords: (parsed.moodRecords || []).map((rec: any) => ({
              ...rec,
              date: new Date(rec.date),
            })),
            sideEffects: (parsed.sideEffects || []).map((rec: any) => ({
              ...rec,
              date: new Date(rec.date),
            })),
            dailyMoodAndSideEffects: (parsed.dailyMoodAndSideEffects || []).map((rec: any) => ({
              ...rec,
              date: new Date(rec.date),
            })),
            nutritionRecords: (parsed.nutritionRecords || []).map((rec: any) => ({
              ...rec,
              date: new Date(rec.date),
            })),
          });
        });
      } else {
        // No existing data, create default user
        const defaultUser: User = {
          name: 'User',
          startDate: new Date(),
          startWeight: 0,
          currentWeight: 0,
          medication: 'Ozempic',
          currentDose: 0.25,
          injectionInterval: 7,
        };
        set({ user: defaultUser, isLoading: false });
        
        // Save default data in background
        requestAnimationFrame(async () => {
          await get().saveToStorage();
        });
      }
    } catch (error) {
      console.error('Failed to initialize store:', error);
      // Ensure we always set isLoading to false on error
      set({ 
        isLoading: false,
        selectedDate: new Date(), // 🚨 确保错误情况下也重置selectedDate
        user: {
          name: 'User',
          startDate: new Date(),
          startWeight: 0,
          currentWeight: 0,
          medication: 'Ozempic',
          currentDose: 0.25,
          injectionInterval: 7,
        }
      });
    }
    
    // 🚨 关键修复：根据CLAUDE.md，selectedDate每次启动都重置为今天
    set({ selectedDate: new Date() });
  },

  saveToStorage: async () => {
    const state = get();
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          user: state.user,
          injections: state.injections,
          weightRecords: state.weightRecords,
          moodRecords: state.moodRecords,
          sideEffects: state.sideEffects,
          dailyMoodAndSideEffects: state.dailyMoodAndSideEffects,
          nutritionRecords: state.nutritionRecords,
        })
      );
    } catch (error) {
      console.error('Failed to save to storage:', error);
    }
  },

  updateUser: async (updates) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    }));
    await get().saveToStorage();
  },

  addInjection: async (injection) => {
    const newInjection: Injection = {
      ...injection,
      id: Date.now().toString(),
    };
    set((state) => ({
      injections: [...state.injections, newInjection].sort(
        (a, b) => b.date.getTime() - a.date.getTime()
      ),
    }));
    await get().saveToStorage();
  },

  updateInjection: async (id, updates) => {
    set((state) => {
      const updatedInjections = state.injections.map(injection =>
        injection.id === id 
          ? { ...injection, ...updates }
          : injection
      );
      
      // Re-sort by date (newest first) since date might have changed
      updatedInjections.sort((a, b) => 
        new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      
      return { injections: updatedInjections };
    });
    await get().saveToStorage();
  },

  deleteInjection: async (id) => {
    set((state) => ({
      injections: state.injections.filter((inj) => inj.id !== id),
    }));
    await get().saveToStorage();
  },

  addWeightRecord: async (weight, date) => {
    const now = Date.now();
    const newRecord: WeightRecord = {
      id: now.toString(),
      date: date || new Date(),
      weight,
      timestamp: now,
    };
    
    set((state) => {
      // Check if this is the first record and if startWeight needs to be set
      const isFirstRecord = state.weightRecords.length === 0;
      const needsStartWeight = !state.user?.startWeight || 
                              state.user.startWeight === 0 || 
                              state.user.startWeight === 200; // Also check for 200
      
      const updatedRecords = [...state.weightRecords, newRecord].sort(
        (a, b) => b.timestamp - a.timestamp
      );
      
      return {
        weightRecords: updatedRecords,
        user: state.user ? {
          ...state.user,
          currentWeight: weight,
          // If first record and no valid startWeight, set it automatically
          ...(isFirstRecord && needsStartWeight ? { startWeight: weight } : {})
        } : null,
      };
    });
    await get().saveToStorage();
  },

  deleteWeightRecord: async (id) => {
    set((state) => {
      const updatedRecords = state.weightRecords.filter(r => r.id !== id);
      
      // If no records left, reset everything to 0
      if (updatedRecords.length === 0) {
        return {
          weightRecords: [],
          user: state.user ? {
            ...state.user,
            startWeight: 0,    // Reset to 0
            currentWeight: 0   // Reset to 0
          } : null
        };
      }
      
      // Otherwise, update to actual values from remaining records
      const sortedByDate = [...updatedRecords].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      return {
        weightRecords: updatedRecords,
        user: state.user ? {
          ...state.user,
          startWeight: sortedByDate[0].weight,     // Earliest record
          currentWeight: updatedRecords[0].weight  // Most recent record (already sorted desc)
        } : null
      };
    });
    await get().saveToStorage();
  },

  deleteMultipleWeightRecords: async (ids) => {
    set((state) => {
      const updatedRecords = state.weightRecords.filter(r => !ids.includes(r.id));
      
      // If no records left, reset everything to 0
      if (updatedRecords.length === 0) {
        return {
          weightRecords: [],
          user: state.user ? {
            ...state.user,
            startWeight: 0,    // Reset to 0
            currentWeight: 0   // Reset to 0
          } : null
        };
      }
      
      // Otherwise, update to actual values from remaining records
      const sortedByDate = [...updatedRecords].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      return {
        weightRecords: updatedRecords,
        user: state.user ? {
          ...state.user,
          startWeight: sortedByDate[0].weight,     // Earliest record
          currentWeight: updatedRecords[0].weight  // Most recent record (already sorted desc)
        } : null
      };
    });
    await get().saveToStorage();
  },

  updateWeightRecord: async (id, weight, date) => {
    set((state) => {
      const updatedRecords = state.weightRecords.map(record => 
        record.id === id 
          ? { ...record, weight, date }
          : record
      );
      
      // Sort by date (newest first for currentWeight)
      updatedRecords.sort((a, b) => b.date.getTime() - a.date.getTime());
      
      // Also get the earliest record for startWeight
      const sortedByDateAsc = [...updatedRecords].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      return {
        weightRecords: updatedRecords,
        user: state.user ? {
          ...state.user,
          startWeight: sortedByDateAsc[0].weight,   // Earliest record
          currentWeight: updatedRecords[0].weight   // Most recent record
        } : null
      };
    });
    await get().saveToStorage();
  },

  addMoodRecord: async (mood, date) => {
    const recordDate = date || get().selectedDate;
    const newRecord: MoodRecord = {
      id: Date.now().toString(),
      date: recordDate,
      mood,
    };
    set((state) => ({
      moodRecords: [...state.moodRecords, newRecord].sort(
        (a, b) => b.date.getTime() - a.date.getTime()
      ),
    }));
    await get().saveToStorage();
  },

  // TODO: These photo methods are not used - my-journey uses separate storage
  // Keeping implementation for potential future migration
  /*
  addPhoto: async (uri, weight, thumbnail) => {
    const newPhoto: Photo = {
      id: Date.now().toString(),
      date: new Date(),
      uri,
      weight,
      thumbnail,
    };
    set((state) => ({
      photos: [...state.photos, newPhoto].sort(
        (a, b) => a.date.getTime() - b.date.getTime()  // Sort ascending for timeline
      ),
    }));
    await get().saveToStorage();
  },

  deletePhoto: async (id) => {
    set((state) => ({
      photos: state.photos.filter(photo => photo.id !== id),
    }));
    await get().saveToStorage();
  },

  getPhotoByDate: (date) => {
    const { photos } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return photos.find(photo => {
      const photoDate = new Date(photo.date);
      photoDate.setHours(0, 0, 0, 0);
      return photoDate.getTime() === targetDate.getTime();
    }) || null;
  },
  */

  addSideEffect: async (symptoms, severity, notes, date) => {
    const recordDate = date || get().selectedDate;
    const normalizedDate = new Date(recordDate);
    normalizedDate.setHours(0, 0, 0, 0);
    
    const existing = get().getSideEffectForDate(normalizedDate);
    if (existing) {
      set((state) => ({
        sideEffects: state.sideEffects.map(se => 
          se.id === existing.id 
            ? { ...se, symptoms, severity, notes }
            : se
        ),
      }));
    } else {
      const newRecord: SideEffect = {
        id: Date.now().toString(),
        date: normalizedDate,
        symptoms,
        severity,
        notes,
      };
      set((state) => ({
        sideEffects: [...state.sideEffects, newRecord].sort(
          (a, b) => b.date.getTime() - a.date.getTime()
        ),
      }));
    }
    await get().saveToStorage();
  },

  // 新增：整合的心情和副作用记录方法
  addMoodAndSideEffect: async (mood, symptoms, severity, notes, date) => {
    const recordDate = date || get().selectedDate;
    const normalizedDate = new Date(recordDate);
    normalizedDate.setHours(0, 0, 0, 0);
    
    // 获取心情对应的emoji
    const emojiMap: Record<DailyMoodAndSideEffects['mood'], DailyMoodAndSideEffects['emoji']> = {
      'terrible': '😭',
      'poor': '😞', 
      'okay': '😐',
      'good': '🙂',
      'excellent': '😄'
    };
    
    const existing = get().getMoodAndSideEffectForDate(normalizedDate);
    if (existing) {
      // 更新现有记录
      set((state) => ({
        dailyMoodAndSideEffects: state.dailyMoodAndSideEffects.map(record => 
          record.id === existing.id 
            ? { 
                ...record, 
                mood, 
                emoji: emojiMap[mood],
                symptoms, 
                severity: symptoms.length > 0 ? severity : null, // 没有症状时severity为null
                notes,
                timestamp: Date.now() // 更新时间戳
              }
            : record
        ),
      }));
    } else {
      // 创建新记录
      const newRecord: DailyMoodAndSideEffects = {
        id: Date.now().toString(),
        date: normalizedDate,
        timestamp: Date.now(),
        mood,
        emoji: emojiMap[mood],
        symptoms,
        severity: symptoms.length > 0 ? severity : null, // 没有症状时severity为null
        notes,
      };
      set((state) => ({
        dailyMoodAndSideEffects: [...state.dailyMoodAndSideEffects, newRecord].sort(
          (a, b) => b.timestamp - a.timestamp
        ),
      }));
    }
    await get().saveToStorage();
  },

  getMoodAndSideEffectForDate: (date) => {
    const { dailyMoodAndSideEffects } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return dailyMoodAndSideEffects.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === targetDate.getTime();
    }) || null;
  },

  updateMoodAndSideEffect: async (id, updates) => {
    set((state) => {
      const emojiMap: Record<DailyMoodAndSideEffects['mood'], DailyMoodAndSideEffects['emoji']> = {
        'terrible': '😭',
        'poor': '😞', 
        'okay': '😐',
        'good': '🙂',
        'excellent': '😄'
      };
      
      const updatedRecords = state.dailyMoodAndSideEffects.map(record =>
        record.id === id 
          ? { 
              ...record, 
              ...updates,
              // 如果更新了mood，同时更新emoji
              ...(updates.mood ? { emoji: emojiMap[updates.mood] } : {}),
              // 如果更新了symptoms且为空数组，将severity设为null
              ...(updates.symptoms !== undefined && updates.symptoms.length === 0 ? { severity: null } : {}),
              timestamp: Date.now() // 更新时间戳
            }
          : record
      );
      
      // 重新排序
      updatedRecords.sort((a, b) => b.timestamp - a.timestamp);
      
      return { dailyMoodAndSideEffects: updatedRecords };
    });
    await get().saveToStorage();
  },

  // 个人自定义副作用管理方法
  addCustomSymptom: async (symptom: string) => {
    const trimmedSymptom = symptom.trim();
    if (!trimmedSymptom) return;
    
    set((state) => {
      if (!state.user) return state;
      
      const existingSymptoms = state.user.customSymptoms || [];
      
      // 避免重复添加
      if (existingSymptoms.includes(trimmedSymptom)) {
        return state;
      }
      
      return {
        user: {
          ...state.user,
          customSymptoms: [...existingSymptoms, trimmedSymptom]
        }
      };
    });
    await get().saveToStorage();
  },

  removeCustomSymptom: async (symptom: string) => {
    set((state) => {
      if (!state.user) return state;
      
      const existingSymptoms = state.user.customSymptoms || [];
      
      return {
        user: {
          ...state.user,
          customSymptoms: existingSymptoms.filter(s => s !== symptom)
        }
      };
    });
    await get().saveToStorage();
  },

  getCustomSymptoms: () => {
    const { user } = get();
    return user?.customSymptoms || [];
  },

  deleteMoodAndSideEffect: async (id: string) => {
    set((state) => ({
      dailyMoodAndSideEffects: state.dailyMoodAndSideEffects.filter(record => record.id !== id)
    }));
    await get().saveToStorage();
  },

  // 营养记录管理方法
  addNutritionRecord: async (protein, carbs, fat, calories, water, notes, date) => {
    const recordDate = date || get().selectedDate;
    const normalizedDate = new Date(recordDate);
    normalizedDate.setHours(0, 0, 0, 0);
    
    const existing = get().getNutritionForDate(normalizedDate);
    if (existing) {
      // 更新现有记录
      set((state) => ({
        nutritionRecords: state.nutritionRecords.map(record => 
          record.id === existing.id 
            ? { 
                ...record, 
                protein, 
                carbs, 
                fat, 
                calories, 
                water, 
                notes,
                timestamp: Date.now()
              }
            : record
        ),
      }));
    } else {
      // 创建新记录
      const newRecord: NutritionRecord = {
        id: Date.now().toString(),
        date: normalizedDate,
        timestamp: Date.now(),
        protein,
        carbs,
        fat,
        calories,
        water,
        notes,
      };
      set((state) => ({
        nutritionRecords: [...state.nutritionRecords, newRecord].sort(
          (a, b) => b.timestamp - a.timestamp
        ),
      }));
    }
    await get().saveToStorage();
  },

  updateNutritionRecord: async (id, updates) => {
    set((state) => {
      const updatedRecords = state.nutritionRecords.map(record =>
        record.id === id 
          ? { ...record, ...updates, timestamp: Date.now() }
          : record
      );
      
      // 重新排序
      updatedRecords.sort((a, b) => b.timestamp - a.timestamp);
      
      return { nutritionRecords: updatedRecords };
    });
    await get().saveToStorage();
  },

  deleteNutritionRecord: async (id) => {
    set((state) => ({
      nutritionRecords: state.nutritionRecords.filter(record => record.id !== id)
    }));
    await get().saveToStorage();
  },

  getNutritionForDate: (date) => {
    const { nutritionRecords } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return nutritionRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === targetDate.getTime();
    }) || null;
  },

  getSideEffectForDate: (date) => {
    const { sideEffects } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return sideEffects.find(se => {
      const seDate = new Date(se.date);
      seDate.setHours(0, 0, 0, 0);
      return seDate.getTime() === targetDate.getTime();
    }) || null;
  },

  getLastInjection: () => {
    const { injections } = get();
    return injections.length > 0 ? injections[0] : null;
  },

  getNextInjectionDate: () => {
    const { user } = get();
    const lastInjection = get().getLastInjection();
    if (!lastInjection || !user) return null;
    return addDays(lastInjection.date, user.injectionInterval);
  },

  getNextInjectionSite: () => {
    const { injections } = get();
    const sites: Injection['site'][] = ['leftThigh', 'rightThigh', 'leftAbdomen', 'rightAbdomen', 'leftArm', 'rightArm'];
    
    if (injections.length === 0) return 'leftThigh';
    
    // Get last 3 injection sites to avoid repetition
    const recentSites = injections.slice(0, 3).map(i => i.site);
    
    // Find a site that hasn't been used in the last 3 injections
    const availableSites = sites.filter(s => !recentSites.includes(s));
    
    if (availableSites.length > 0) {
      return availableSites[0];
    }
    
    // If all sites have been used recently, use the least recent
    const lastInjection = injections[0];
    const currentIndex = sites.indexOf(lastInjection.site);
    return sites[(currentIndex + 1) % sites.length];
  },

  getCurrentConcentration: () => {
    const { injections } = get();
    return calculateConcentration(injections, new Date());
  },

  getConcentrationPhase: () => {
    const concentration = get().getCurrentConcentration();
    return getPhase(concentration);
  },

  getConcentrationColor: () => {
    const phase = get().getConcentrationPhase();
    return getPhaseColor(phase);
  },

  getJourneyDays: (upToDate?: Date) => {
    const { user } = get();
    if (!user) return 0;
    const targetDate = upToDate || new Date();
    // Calculate days from start to the specified date
    const days = differenceInDays(targetDate, user.startDate);
    // Don't show negative days for dates before start
    return Math.max(0, days);
  },

  getTotalWeightLost: (upToDate?: Date) => {
    const { weightRecords } = get();
    
    // If no weight records exist, don't calculate
    if (weightRecords.length === 0) return 0;
    
    const targetDate = upToDate || new Date();
    
    // Filter records up to the specified date
    const recordsUpToDate = weightRecords.filter(record => 
      new Date(record.date) <= targetDate
    );
    
    if (recordsUpToDate.length === 0) return 0;
    
    // Use the unified getStartWeight function
    const startWeight = get().getStartWeight();
    if (!startWeight) return 0;
    
    // Get weight from the most recent record up to the date
    const currentWeight = recordsUpToDate[0].weight;  // Already sorted desc
    
    return Math.max(0, startWeight - currentWeight);
  },

  getStartWeight: () => {
    const state = get();
    
    // Only use actual weight records, never trust user.startWeight
    if (state.weightRecords.length > 0) {
      const sorted = [...state.weightRecords].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      return sorted[0].weight;
    }
    
    // No records = no starting weight
    return null;
  },

  selectDisplayWeightLbByDate: (date: Date) => {
    const state = get();
    const targetDate = new Date(date);
    targetDate.setHours(23, 59, 59, 999); // 设置为当天结束时间
    
    // 获取目标日期及之前的所有记录
    const recordsUpToDate = state.weightRecords.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate <= targetDate;
    });
    
    if (recordsUpToDate.length === 0) {
      return null; // 该日期之前没有任何记录
    }
    
    // 按时间戳排序，获取最近的记录
    const sortedRecords = recordsUpToDate.sort((a, b) => 
      b.timestamp - a.timestamp
    );
    
    return sortedRecords[0].weight;
  },

  selectWeightSparklineData: (fromDate: Date, toDate: Date) => {
    const state = get();
    const result: Array<{dateISO: string, value: number | null}> = [];
    
    // 生成日期范围
    const current = new Date(fromDate);
    while (current <= toDate) {
      const dateISO = current.toISOString().split('T')[0];
      const weight = get().selectDisplayWeightLbByDate(current);
      
      // 不向未来延伸数据 - 只显示有实际记录的carry-forward值
      const hasRecordOnOrBefore = state.weightRecords.some(record => {
        const recordDate = new Date(record.date);
        return recordDate <= current;
      });
      
      result.push({
        dateISO,
        value: hasRecordOnOrBefore ? weight : null
      });
      
      current.setDate(current.getDate() + 1);
    }
    
    return result;
  },

  setSelectedDate: (date: Date) => {
    set({ selectedDate: date });
  },

  // 🗑️ 已移除setSelectedDateWithSource - 不再使用协调器

  getMoodForDate: (date: Date) => {
    const { moodRecords } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return moodRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === targetDate.getTime();
    }) || null;
  },

  getWeightForDate: (date: Date) => {
    const { weightRecords } = get();
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    
    return weightRecords.find(record => {
      const recordDate = new Date(record.date);
      recordDate.setHours(0, 0, 0, 0);
      return recordDate.getTime() === targetDate.getTime();
    }) || null;
  },

  getConcentrationForDate: (date: Date) => {
    const { injections } = get();
    return calculateConcentration(injections, date);
  },
  getRemainingMgForDate: (date: Date) => {
    const { injections } = get();
    return calculateRemainingMg(injections, date);
  },
  getTotalInjectedMg: (upToDate?: Date) => {
    const { injections } = get();
    const targetDate = upToDate || new Date();
    
    return injections
      .filter(injection => {
        const injDate = injection.date instanceof Date ? injection.date : new Date(injection.date);
        return injDate <= targetDate;
      })
      .reduce((sum, injection) => sum + parseFloat(injection.dose.toString()), 0);
  },
  getCurrentMgAndPercentage: () => {
    const now = new Date();
    const remainingMg = get().getRemainingMgForDate(now);
    const totalMg = get().getTotalInjectedMg(now);
    const percentage = totalMg > 0 ? (remainingMg / totalMg) * 100 : 0;
    
    return {
      remainingMg: parseFloat(remainingMg.toFixed(2)),
      percentage: Math.round(percentage)
    };
  },

  
  exportBackup: async () => {
    const state = get();
    try {
      // Get journey photos from separate storage
      const journeyPhotos = await AsyncStorage.getItem('journey_photos');
      
      const backup = {
        version: '1.0',
        exportDate: new Date().toISOString(),
        storeData: {
          user: state.user,
          injections: state.injections,
          weightRecords: state.weightRecords,
          moodRecords: state.moodRecords,
          sideEffects: state.sideEffects,
          dailyMoodAndSideEffects: state.dailyMoodAndSideEffects,
          nutritionRecords: state.nutritionRecords,
        },
        journeyPhotos: journeyPhotos ? JSON.parse(journeyPhotos) : [],
      };
      
      return JSON.stringify(backup);
    } catch (error) {
      console.error('Failed to export backup:', error);
      throw error;
    }
  },
  
  importBackup: async (data: string) => {
    try {
      const backup = JSON.parse(data);
      
      // Restore main store data
      if (backup.storeData) {
        const { user, injections, weightRecords, moodRecords, sideEffects, dailyMoodAndSideEffects, nutritionRecords } = backup.storeData;
        
        set({
          user: user ? {
            ...user,
            startDate: new Date(user.startDate),
          } : null,
          injections: (injections || []).map((inj: any) => ({
            ...inj,
            date: new Date(inj.date),
          })),
          weightRecords: (weightRecords || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          })),
          moodRecords: (moodRecords || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          })),
          sideEffects: (sideEffects || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          })),
          dailyMoodAndSideEffects: (dailyMoodAndSideEffects || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          })),
          nutritionRecords: (nutritionRecords || []).map((rec: any) => ({
            ...rec,
            date: new Date(rec.date),
          })),
        });
        
        await get().saveToStorage();
      }
      
      // Restore journey photos to separate storage
      if (backup.journeyPhotos) {
        await AsyncStorage.setItem('journey_photos', JSON.stringify(backup.journeyPhotos));
      }
    } catch (error) {
      console.error('Failed to import backup:', error);
      throw error;
    }
  },
}));