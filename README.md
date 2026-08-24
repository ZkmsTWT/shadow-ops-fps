# SHADOW OPS - 手机端 HTML5 FPS

全仿 COD/泰坦陨落 手感的手机端 FPS，纯 HTML5 + Three.js (r128)，无构建工具。

## 当前版本 v15

- **纯净视角**：第一人称手臂/枪/腿模型已全部移除（验证命中用），仅保留红点准星、狙击镜、受击特效；命中确认后再逐步适配动画
- **命中修复**：子弹起点沿视线前伸 0.9m（枪口延伸出屏幕），raycast 步长 0.04m，hitbox 与模型统一 1.0 缩放
- **键位即时生效**：设置页改键后立即保存并生效（`InputManager.setControl`）
- **长按蹲/趴默认关闭**：设置里可单独开关长按蹲/趴/开镜
- **Bot 不再穿墙开枪**：bot 开火前做视线遮挡检测（`hasLineOfSight`）
- **高帧率**：渲染像素比强制为 1

## 功能

滑铲 / 滑墙 / 攀爬 / 爪刀近战 / 三档灵敏度 / HUD 自定义编辑器 / 键鼠+触控双输入 / 无限备弹

## 运行

```bash
cd FPSGame
python3 -m http.server 8080
```

浏览器打开 `http://localhost:8080/index.html?v=15`（改版本号强刷缓存）。
手机访问同一局域网 IP 即可。

## 打包 APK
见 [BUILD_APK.md](BUILD_APK.md)（Cordova / Capacitor）。
