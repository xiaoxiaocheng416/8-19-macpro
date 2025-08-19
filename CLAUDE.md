# GLP-1 Tracker 项目配置

## 🏗️ 项目架构
- **框架**: React Native + Expo (~53.0.20)
- **状态管理**: Zustand v5.0.7 (stores/useStore.ts)
- **样式系统**: 自定义Theme系统 (constants/theme.ts)
- **导航**: Expo Router v5.1.4 (基于文件的路由)
- **图标**: Lucide React Native v0.539.0
- **日期处理**: date-fns v4.1.0
- **数据持久化**: AsyncStorage v2.1.2
- **类型系统**: TypeScript ~5.8.3

## 📐 核心设计原则
1. **🚫 禁止硬编码** - 所有颜色/间距必须使用theme系统
2. **💪 TypeScript严格** - 所有组件必须类型安全
3. **♻️ 组件复用** - 使用现有Card/Button/Typography组件
4. **🔄 数据统一** - 通过Zustand Store管理所有状态
5. **⚡ 实用优于优雅** - 简单的实现比完美的设计更有价值

## 🚀 当前进度 (2024-12-15 更新)
- ✅ **Phase 1**: 首页纯化完成 - 移除记录功能，添加TodaysTasks
- ✅ **Phase 2**: Track页面基础架构完成 - 自定义Tab系统
- 🚧 **Phase 3**: 实现4个Tab功能中 (修订版架构)
- ⏳ **Phase 4**: Progress页面增强 - 添加Mood/Side Effects分析
- ⏳ **Phase 5**: 底部导航调整和细节优化

## 🎯 核心功能模块

### 1. 药物浓度计算
- **算法**: Bateman药代动力学模型 (utils/concentration-algorithm.js)
- **支持药物**: Ozempic, Mounjaro等GLP-1类药物
- **实时计算**: 基于注射时间和剂量的动态浓度

### 2. 全局日期系统
- **核心原则**: selectedDate不持久化，每次启动重置为今天
- **数据流**: selectedDate通过GlobalDateHeader在所有页面同步
- **历史查看**: 支持切换日期查看历史数据

### 3. 数据记录系统
- **注射记录**: 时间/剂量/部位/药物类型
- **体重管理**: 每日体重记录和趋势分析
- **心情与副作用整合**: 5个表情评分 + 症状监控 (7天趋势可视化)
- **营养追踪**: 蛋白质/碳水/脂肪/卡路里记录

### 4. 双存储架构
```
AsyncStorage
├── 'glp1-tracker-data'     # 主Store - 结构化数据
└── 'journey_photos'        # 独立存储 - Photo Service
```

## ⚠️ 重要技术决策记录

### 架构决策
- **2024-12-15**: 使用自定义Tab而非React Native Tab View (更好的样式控制)
- **2024-12-15**: selectedDate每次启动重置为今天 (避免用户迷失在历史中)
- **2024-12-15**: 渐进式替换策略 - 保留injection.tsx作为备份
- **已确立**: 双存储系统 - 主数据和照片分离存储

### UI/UX决策
- **首页专注**: 移除记录功能，专注于状态查看和任务导航
- **Track页面**: 统一的数据记录中心，4个Tab分类管理
- **Progress页面**: 多维度数据分析和可视化展示

## 📂 重要文件路径

### 核心架构
- `stores/useStore.ts` - Zustand全局状态管理
- `constants/theme.ts` - 主题配置系统
- `utils/concentration-algorithm.js` - 药物浓度计算算法

### 页面结构
- `app/(tabs)/index.tsx` - 首页 (已纯化)
- `app/(tabs)/track.tsx` - 数据记录页面 (新建)
- `app/(tabs)/progress.tsx` - 数据分析页面
- `app/(tabs)/profile.tsx` - 用户设置页面
- `app/(tabs)/injection.tsx` - 备份页面 (href: null)

### 组件系统
- `components/ui/` - 基础UI组件 (Card/Button/Typography)
- `components/track/` - Track页面专用组件
- `components/journey/` - My Journey功能组件
- `components/DatePicker/` - 全局日期选择系统

### 服务层
- `services/PhotoStorageService.ts` - 照片存储管理

## 🛠️ 常用开发命令

```bash
# 开发服务器
npm start                    # 启动Expo开发服务器
npm run ios                  # iOS模拟器
npm run android             # Android模拟器
npm run web                 # Web版本

# 代码质量
npx tsc --noEmit            # TypeScript类型检查
grep -r "color.*:" --include="*.tsx" . | grep -v "theme.colors"  # 检查硬编码颜色

# 项目分析
find . -name "*.tsx" -o -name "*.ts" | wc -l    # 统计文件数量
```

## 📋 当前待办事项

### Phase 3 - Track页面Tab实现 (修订版架构)
- [x] **InjectionTab** - 注射记录和浓度监控 ✅
- [x] **WeightTab** - 体重管理和趋势分析 ✅
- [ ] **SideEffectsTab** - 整合心情评分(5个表情)和副作用记录
- [ ] **NutritionTab** - 营养摄入记录 (Protein/Carbs/Fat/Calories)

### Phase 4 - Progress页面增强
- [ ] **MoodPatterns组件** - 扩展心情趋势分析 (30天/90天)
- [ ] **SideEffectsAnalysis组件** - 症状模式识别和相关性分析
- [ ] **NutritionInsights组件** - 营养摄入分析和建议
- [ ] **Achievements组件** - 里程碑和连续记录天数

### 技术优化
- [ ] Tab内容懒加载优化
- [ ] 图表组件React.memo优化
- [ ] 大数据列表虚拟化

## 🎨 设计系统规范

### Theme使用规则
```typescript
// ✅ 正确使用
backgroundColor: theme.colors.card
paddingHorizontal: theme.spacing.md
borderRadius: theme.borderRadius.md

// ❌ 禁止硬编码
backgroundColor: '#ffffff'
paddingHorizontal: 16
borderRadius: 8
```

### 组件层次
```
Screen (SafeAreaView)
├── GlobalDateHeader     # 标准化日期选择
├── Content (ScrollView)
│   ├── Card             # 统一容器
│   │   ├── Typography   # 文本组件
│   │   └── Button       # 交互组件
│   └── CustomComponent  # 特定功能组件
```

## 🔧 开发环境配置

### 必需依赖关系
- **React**: 19.0.0
- **React Native**: 0.79.5
- **Expo SDK**: ~53.0.20
- **Node.js**: >= 18.x (推荐LTS)

### 开发工具集成
- **TypeScript**: 严格模式，所有组件类型安全
- **Expo Router**: 基于文件的路由系统
- **React Native SVG**: 图表和图形渲染
- **Expo Haptics**: 触感反馈

## 📊 性能监控指标

### 关键性能目标
- **启动时间**: < 3秒 (通过优化数据加载)
- **Tab切换**: < 100ms (懒加载实现)
- **数据操作**: < 500ms (AsyncStorage优化)
- **图表渲染**: < 1秒 (SVG + memo优化)

### 内存管理
- **图片压缩**: 照片存储双分辨率系统
- **数据分页**: 大列表虚拟化
- **组件缓存**: React.memo和useMemo优化

## 🐛 已知问题和解决方案

### TypeScript问题
- **现状**: 部分文件存在TypeScript错误 (主要是fontWeight类型)
- **策略**: 新代码严格类型安全，历史代码逐步修复

### 性能优化
- **Track页面**: 实现Tab内容懒加载
- **Progress页面**: 大数据图表分页加载
- **照片系统**: 预加载和缓存策略

## 📈 项目统计

- **总文件数**: ~50+ TypeScript/JavaScript文件
- **组件数**: ~20+ 可复用组件
- **页面数**: 4个主要Tab页面 + 6个Stack页面
- **存储大小**: 主数据 < 1MB, 照片动态管理
- **支持平台**: iOS/Android (React Native), Web (Expo)

## 🤝 开发交互规范

### 每个功能开始前必须提供：

1. **需求理解** - 我理解的功能是什么
2. **实施方案** - 我打算如何实现
3. **Wireframe** - UI布局草图
4. **任务清单** - 具体的实施步骤
5. **风险提示** - 可能的问题和解决方案

### 标准交互模板：
```
📋 功能：[功能名称]

1️⃣ 需求理解
我理解这个功能需要：
• 核心功能点1
• 核心功能点2  
• 数据流向

2️⃣ 实施方案
技术选择：
• 复用组件：[列出]
• 新建组件：[列出]
• Store交互：[说明]

3️⃣ Wireframe
┌─────────────────────┐
│     UI布局草图       │
└─────────────────────┘

4️⃣ 任务清单
☐ Task 1: 具体任务
☐ Task 2: 具体任务
☐ Task 3: 具体任务

5️⃣ 风险与解决
• 风险1：[描述] → 解决：[方案]

确认无误后开始实施？[Y/N]
```

### 每次开始新功能时的固定问句：
1. "这个功能的核心需求是什么？"
2. "需要复用哪些现有组件？"
3. "UI应该是什么样子？"
4. "实施步骤是什么？"
5. "有什么潜在风险？"

### 开发者偏好配置

#### 🧑‍💻 交流规范
- **语言**: 代码注释用中文，技术交流用中文
- **风格**: 实用优于优雅，简单优于复杂
- **理念**: 避免过度设计，注重可维护性

#### 🛠️ 编码习惯
- 优先使用成熟的开源方案
- 代码要有清晰的中文注释
- 错误处理必须完善
- 性能优化要有数据支撑
- 每个功能完成后必须测试

#### 📱 React Native开发规范
- 严格使用TypeScript，组件类型安全
- 样式使用theme系统，禁止硬编码
- 使用函数式组件和Hooks
- 状态管理统一用Zustand
- 注重用户体验和响应式设计

#### 🔄 工作流程
- commit信息要清晰明了
- 代码要考虑团队协作
- 保持与CLAUDE.md同步更新
- 遵循项目既定的架构决策

## 📊 SideEffectsTab数据模型 (新增)

### 心情评分系统
```typescript
interface MoodEntry {
  id: string;
  date: Date;
  timestamp: number;
  mood: 'terrible' | 'poor' | 'okay' | 'good' | 'excellent';
  emoji: '😭' | '😞' | '😐' | '🙂' | '😄';
}
```

### 副作用记录系统
```typescript
interface SideEffectEntry {
  id: string;
  date: Date;
  timestamp: number;
  symptoms: ('nausea' | 'headache' | 'fatigue' | 'constipation' | 'dizziness' | 'other')[];
  severity: 'mild' | 'moderate' | 'severe' | null; // null when no symptoms
  notes?: string; // for "other" symptom details
}
```

### 整合保存逻辑
```typescript
interface DailyMoodAndSideEffects {
  id: string;
  date: Date;
  timestamp: number;
  mood: MoodEntry['mood'];
  emoji: MoodEntry['emoji'];
  symptoms: SideEffectEntry['symptoms'];
  severity: SideEffectEntry['severity'];
  notes?: string;
}
```

### UI设计规范
- **表情选择**: 5个表情按钮，单选，必填
- **症状选择**: 多选checkbox，可选
- **严重程度**: 只在有症状时显示，单选
- **图表显示**: 7天趋势，心情曲线 + 副作用频率柱状图
- **保存策略**: 整体保存，即使无副作用也记录完整条目

---

**最后更新**: 2024-12-15 (新增SideEffectsTab架构)  
**维护者**: Claude Code Development Team  
**版本**: v1.1.0 (Phase 3 修订版，Tab架构调整)