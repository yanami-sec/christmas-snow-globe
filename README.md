# 玫瑰雪夜 · 星光圣诞树

粉色粒子圣诞树在星尘球里亮起，驯鹿雪橇沿着灯带升空，右侧慢慢写出 Merry Christmas。

## 打开网页

- [在线体验](https://yanami-sec.github.io/christmas-snow-globe/)，打开网页即可试玩。
- [下载免安装版](https://github.com/yanami-sec/christmas-snow-globe/releases/latest/download/christmas-snow-globe-offline.zip)，解压后双击 `rose.html`。照片、字体和脚本都已嵌进 HTML，断网也能打开。

## 怎么玩

- 拖动圣诞树调整角度。点击「散开看照片」，照片会绕着星尘球转，点任意一张可以看大图。
- 点击飘落的雪花，或使用左上角的入口，进入冰晶世界。长按雪花可以把它接住。
- 在雾玻璃上用鼠标或手指写下祝福，再点「送给冰花」。字会化成雪落进花苞，冰花随后展开。可以拖动冰花旋转，也可以点湖面激起涟漪。

## 修改与构建

在仓库根目录用 Node.js 运行以下命令。脚本会更新粉色版 `dist/rose.html` 和经典版 `dist/tree-particles.html`。

```sh
node tools/build-tree-particles.cjs
```

想更换环绕圣诞树的照片，替换 `assets/tree-photos/` 中对应的 WebP 文件，再运行构建命令。

## 第三方组件

- [Three.js（MIT）](vendor/THREE-LICENSE.txt)
- [Great Vibes 字体（SIL OFL）](assets/GreatVibes-OFL.txt)
- [冰晶蝴蝶素材（改编自 Gravity Heart，MIT）](assets/IceButterfly-MIT.txt)
