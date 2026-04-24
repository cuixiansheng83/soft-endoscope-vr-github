# 软式内镜清洗 VR 互动训练

一个最小静态网页 App，用 WebXR + Three.js 模拟软式内镜清洗再处理训练。无需安装 npm、无需构建，上传到 GitHub Pages 后即可访问。

## 直接上传 GitHub

把这些文件和目录上传到 GitHub 仓库根目录：

- `index.html`
- `src/`
- `vendor/`
- `.nojekyll`
- `README.md`

然后在 GitHub 仓库中打开 `Settings` → `Pages`，选择 `Deploy from a branch`，分支选 `main`，目录选 `/root`。

## 本地预览

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

访问 `http://127.0.0.1:4173/`。

## 已实现

- 3D 清洗工作台、清洗槽、软式内镜、HLD/AER 槽、干燥存放柜和工具托盘。
- 8 个训练步骤：床旁预清洁、泄漏测试、拆卸与酶洗浸泡、手工刷洗通道、冲洗漂洗、目视检查、高水平消毒/AER、干燥存放与追溯。
- 鼠标和 VR 控制器射线选择，选工具后点击发光目标完成动作。
- 步骤进度、即时反馈、错误工具扣分和 VR 内 3D 信息板。
- 移动窄屏自适应布局，普通浏览器可作为培训预演使用。

## 依据与边界

训练流程参考 CDC/HICPAC 关于软式内镜再处理和高水平消毒的公开建议，以及 AAMI ST91:2021 的流程范围说明。此 App 是情景化培训原型，不替代医院 SOP、设备 IFU、清洗消毒剂 IFU 或当地监管要求。

- CDC: Recommendations for Disinfection and Sterilization in Healthcare Facilities
- CDC/HICPAC: Essential Elements of a Reprocessing Program for Flexible Endoscopes
- AAMI: ANSI/AAMI ST91:2021 flexible and semi-rigid endoscope processing overview
