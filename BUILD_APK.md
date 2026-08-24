# Shadow Ops FPS - APK 打包指南

本项目是纯 HTML5 + Canvas 小游戏，可以通过 Cordova 或 Capacitor 打包成 Android APK。

## 方法一：Cordova（推荐，简单快速）

### 1. 安装依赖
```bash
npm install -g cordova
```

### 2. 添加 Android 平台
```bash
cordova platform add android
```

### 3. 构建 APK
```bash
cordova build android
```
生成的 APK 在 `platforms/android/app/build/outputs/apk/debug/app-debug.apk`

### 4. 签名发布版（可选）
```bash
cordova build android --release
```

---

## 方法二：Capacitor（现代化方案）

### 1. 安装依赖
```bash
npm install @capacitor/core @capacitor/android @capacitor/cli
```

### 2. 初始化并同步
```bash
npx cap init ShadowOpsFPS com.shadowops.fpsdemo
npx cap add android
npx cap copy
npx cap sync
```

### 3. 用 Android Studio 打开并构建
```bash
npx cap open android
```

---

## 注意事项

1. **横屏锁定**：`config.xml` 已设置 `Orientation` 为 `landscape`。
2. **全屏沉浸**：`main.js` 已监听 `deviceready`，会自动隐藏状态栏。
3. **触摸控制**：移动设备会自动显示虚拟摇杆和按钮。
4. **权限**：本游戏不需要网络、摄像头等敏感权限。
5. **性能**：使用 2D Canvas 渲染，建议中低端机也能流畅运行。

---

## 本地测试

直接用浏览器打开 `index.html`，或启动本地服务器：
```bash
npm run serve
```
然后访问 http://localhost:8080

## 操作说明

| 按键 | 功能 |
|------|------|
| W/A/S/D | 移动 |
| 鼠标 | 视角 |
| 左键 | 开火 |
| 右键 | 瞄准 |
| 空格 | 跳跃 |
| Shift | 冲刺 |
| C | 下蹲切换 |
| X | 趴下切换 |
| V | 滑铲 |
| R | 换弹 |
| Q/1/2 | 切换主副武器 |
| Esc | 暂停 |

移动端：左下角摇杆移动，右侧按钮控制动作，屏幕右侧空白处滑动转向。