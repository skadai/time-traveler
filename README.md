# 时间旅人 · Time Traveler

浏览器历史冒险游戏合集。目录是一个可拖动的场景球。鼠标滚轮或双指缩放，点击画面选择章节，再点中央画面或「进入章节」开始。键盘用左右键和 Enter。音效默认关闭。游戏需要 WebGL2。

| 路径 | 内容 | 来源 |
| --- | --- | --- |
| / | 选章、画廊、语言切换 | src/gallery.ts、src/gallery.css、chapters.json |
| /ski/ | 最后五英里 | b12caa3 与双拇指触控版 |
| /pardon/ | 赦免令 | 7c4e34d 与双拇指触控版，过岗说明随结算语言更新 |
| /cat/ | 屋顶上的猫（第三章第一段） | src/cat，小猫模型由 scripts/sculpt-cat.py 在 Blender 4.2 中生成 |

各章入口使用独立的 Vite 页面，共用 Three.js、触控和语言设置。目录素材取自项目的六张概念画和三十张游戏截图。默认中文，可切换英文。桌面端用 WASD 或方向键及空格，骑马时 E 伸手。移动端用左侧摇杆和右侧动作键。暂停后可返回选章页。目录不会提前加载游戏引擎和全部录音。

## 本地运行

使用 Node.js 24 或更高版本与 npm。在项目根目录依次运行以下命令。

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## 发布

本项目使用官方 cf CLI 1.0.0-beta.12 与对应的 Build Output v0。构建包由锁文件固定，无 Wrangler 依赖。升级 cf 时请同步升级 @cloudflare/config 和 @cloudflare/build-output-utils，并先做预检。部署到 cloudflare.config.ts 中的独立静态资源 Worker。未设置自定义域名。

```sh
npm run build
node scripts/package.mjs
cf deploy --prebuilt --dry-run
# 确认目标账户与 Worker 后发布
cf deploy --prebuilt
```

## 增加章节

1. 在 chapters.json 中添加唯一的英文路径 id、年份 year、中文和英文的地点 place、标题 title、简介 story，以及图片数量 frames。
2. 增加同名目录及 index.html，引用该章入口脚本。放入至少两张 public/stills/{id}-{序号}.webp，序号从 0 开始。第 0 张为主画面。
3. 在章节主页与暂停菜单提供 /#{id} 链接。构建会自动加入选章列表、球面和多页入口。运行 npm test 和 npm run build，检查两个方向的触控、键盘、返回路径与陌生路径 404。
