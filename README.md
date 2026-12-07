# Seamaty 扫码查试剂

手机网页：https://piotrdong-dotcom.github.io/seamaty-scan/

打开网页会尝试启动后置相机。首次使用需允许相机权限；若浏览器要求用户操作，点击「开启相机扫描」。支持 iPhone Safari 与 Android Chrome 的标准相机接口，并内置 qr-scanner 1.4.2 的解码兼容方案。需要 HTTPS（本地测试可用 localhost）。

扫描完整二维码后，在其中查找 data.json 中的非空 LOT。唯一匹配时，Reagent 和 REF 分两行展示，中间留明显空行；没有匹配或匹配多个记录则提示，不任意选取结果。识别后关闭相机，点击「重新扫描」继续。切到后台也关闭相机。

附带照片识别及 LOT 下拉选择查询，选择后自动显示结果。照片失败时可裁剪到二维码附近，或用 JPG/PNG 重新拍摄。所有识别均在浏览器本机完成，无照片上传接口。

## 语言

支持 Polski / English / 中文。首次打开按 navigator.languages 中首个支持的语言选择，全部不支持则使用英语。顶部选择器可随时切换，选择保存在本机 localStorage 中。Reagent、REF、LOT 保留原表值。

## 数据

data.json 来源：用户提供的 Seamaty Scan to Check.xlsx / Sheet1，列 Reagent、REF、LOT。2026-12-07 导入，共 14 行，其中 13 行有 LOT。HbA1c Kit-S（MD10798）缺少 LOT，保留但不参与匹配。

更新时编辑 data.json，LOT 一律使用字符串，保留可能的前导零。公开 GitHub Pages 的静态查询表可被访问者读取。

## 运行和验证

无需构建或安装依赖。`python3 -m http.server 8765` 后访问 http://localhost:8765。

`node test.mjs` 检查全部 LOT、长数字串、未知及冲突匹配。使用示例 HEIC 转换的完整 PNG 照片已验证照片扫码，得到 LOT 261774 → 18 General Chemistry ll / AW00866；390px 手机布局已检查。真实 iPhone / Android 相机硬件尚需实机验证。

在 GitHub Settings → Pages 中选择 Deploy from a branch，main / (root)，保存，即可发布。

## 依赖

vendor/ 包含 qr-scanner 1.4.2 及其 MIT 许可证，来源 https://github.com/nimiq/qr-scanner 。无需运行时 CDN。原始示例照片和 Excel 未包含在公开仓库。

相机启动支持取消和超时重试，每次使用独立的视频元素以隔离过期权限请求。页面脚本、样式与语言文件使用同步版本号，避免浏览器缓存混用导致初始化中断。
