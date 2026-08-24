# Shadow Ops FPS - 极简战术 FPS Demo

一个基于 HTML5 Canvas 的轻量级第一人称射击小游戏，画风简洁、机动性高、镜头晃动拟真。

## 项目结构

```
FPSGame/
├── index.html          # 主页面
├── css/style.css       # 样式表
├── js/
│   ├── weaponData.js   # 武器数据
│   ├── renderer.js     # 2D Canvas 渲染器
│   ├── player.js       # 玩家/Bot 逻辑
│   ├── world.js        # 地图、碰撞、AI
│   ├── input.js        # 键盘/鼠标/触摸输入
│   ├── game.js         # 游戏主循环
│   ├── ui.js           # 菜单 UI
│   └── main.js         # 入口
├── assets/             # 图标资源（可替换）
├── config.xml          # Cordova 配置
├── capacitor.config.json # Capacitor 配置
├── package.json        # Node 依赖
├── manifest.json       # PWA 配置
├── sw.js               # Service Worker
├── test.js             # 基础测试
└── BUILD_APK.md        # APK 打包指南
```

## 已实现功能

### 主页
- 多人游戏（本地 Bot 对战）
- 训练场
- 背包设置
- 游戏设置

### 武器系统（Demo）
- 主武器：AK-47 步枪、SKS 射手步枪、M249 机枪、AA-12 霰弹枪、AWP 狙击枪
- 副武器：沙漠之鹰
- 近战：爪刀
- 每把武器独立的伤害、射速、后坐力、弹容、换弹时间

### 动作系统
- 镜头晃动（后坐力、受伤、移动脚步晃动）
- 跳跃
- 下蹲/趴下（高度变化，速度变化）
- 滑铲（高速滑行后进入趴下）
- 冲刺
- 动作衔接平滑过渡

### 画面
- 极简低多边形画风
- 天空/地面网格
- 3D 投影墙体
- 枪口火焰
- 受伤红屏
- 子弹轨迹
- 狙击枪开镜效果

### 操作
- PC：WASD 移动，鼠标瞄准，左键开火，右键瞄准，空格跳，Shift 冲刺，C 下蹲，X 趴下，V 滑铲，R 换弹，Q/1 切枪
- 移动端：左下角虚拟摇杆，右侧动作按钮，右侧屏幕滑动转向

## 运行方式

```bash
# 本地服务器
npm run serve
# 或
python3 -m http.server 8080

# 基础测试
npm test
```

## APK 打包

详见 `BUILD_APK.md`，支持 Cordova 和 Capacitor 两种方式。

```bash
# Cordova 快速打包
npm install -g cordova
cordova platform add android
cordova build android
```

## 兼容性

- 现代浏览器（Chrome、Firefox、Safari、Edge）
- Android WebView（Cordova/Capacitor）
- 推荐横屏游玩

## 后续可扩展

- 添加更多武器和地图
- 联网多人对战（WebSocket）
- 更复杂的光照和粒子效果
- 声音系统（射击、脚步、环境音）
- 成就和任务系统