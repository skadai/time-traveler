# 时间旅人 · Time Traveler

浏览器历史冒险游戏合集。目录是一个可拖动的场景球。鼠标滚轮或双指缩放，点击画面选择章节，再点中央画面或「进入章节」开始。底部的五张剧照可直接进入相应章节。键盘用左右键和 Enter。选章音效默认关闭。游戏需要 WebGL2。

| 路径 | 内容 | 来源 |
| --- | --- | --- |
| / | 选章、画廊、语言切换 | src/gallery.ts、src/gallery.css、chapters.json |
| /ski/ | 最后五英里 | b12caa3 与双拇指触控版 |
| /pardon/ | 赦免令 | 7c4e34d 与双拇指触控版，过岗说明随结算语言更新 |
| /cat/ | 屋顶上的猫（第三章） | src/cat，小猫模型由 scripts/sculpt-cat.py 在 Blender 4.2 中生成 |
| /lampkeeper/ | 守灯人（第四章） | src/lampkeeper，场景与制作说明见 scripts/lampkeeper/README.md |
| /shanhai/ | 山海连城（终章） | src/shanhai，模型由 scripts/shanhai/sculpt.py 在 Blender 5.2 中生成 |

各章入口使用独立的 Vite 页面，共用 Three.js、触控和语言设置。目录素材取自项目的概念画和游戏截图。默认中文，可切换英文。桌面端用 WASD 或方向键及空格，骑马时 E 伸手。移动端用左侧摇杆和右侧动作键。暂停后可返回选章页。目录不会提前加载游戏引擎和全部录音。

## 手机加载与轻量版

章节入口直接带有启动提示和样式。常规入口在 6 秒后提供「进入轻量版」和「重新载入」。脚本启动失败或关键模型下载失败时，只自动切换一次，沿用同一域名和章节，保留查询参数及书房锚点。轻量入口为 `/ski/quick/`、`/pardon/quick/`、`/cat/quick/` 、`/lampkeeper/quick/` 和 `/shanhai/quick/`，由 `npm run build` 从相同的游戏代码生成，请用 `npm run preview` 测试。

轻量版将程序、样式和启动必需模型随 HTML 发送。它限制渲染分辨率并降低阴影等开销，保留正常入口的画质偏好。仍需要 WebGL2。前三章和终章的声音、史料与南极帐篷的精细模型继续按需联网加载。第四章的轻量入口内嵌了模型、图片和语音。

## 第一章

旁白、对白和结局录音统一使用英语。切换界面语言只改变文字与字幕。开始滑行后会预载合影和怀表等英文语音，联网后补载失败的录音，仅恢复仍在显示的台词。资料图片、翻页预览和缩略图均来自本站 /scott/ 下的 WebP 文件，出处链接供读者自行查阅。

在坡顶前按空格或点跳跃，腾空后连按方向键或拨动摇杆。↑↑ 展翅，↓↓ 抱膝，←→ 交叉，→→ 侧翻，↑↓ 双周空翻，←↑ 偏轴螺旋。每次腾空只能选一种连招。长坡还可以在翻滚后再按跳跃接转体。滑行速度上限为 45 公里/时，平地连续蹬地约 9 秒。

靠近风雪中的奥茨即可得到指路提示。岔路方向每局随机，选错后继续滑到黑帐篷，搜索耗尽剩余时间。结局中的「幕后故事」可查看 12 张照片和文献，支持键盘、滑动翻页与点按放大。图片来自 Scott-1912.zip，原始出处见 public/scott/sources.txt。相册中标明了游戏虚构的部分。

## 第二章

第二章「赦免之后」可从选马页、四种结局或 /pardon/#books 打开。五种俄文旧版按所示版本的年份排列，点图放大，左右滑动或按方向键翻阅。图版来自 Wikimedia Commons 标为公有领域的扫描件，转成 WebP 后随站点托管在 public/books/。src/pardon/books.ts 逐本保留图版、章节和原文链接。中英文摘句译自对应俄文段落。

## 第三章

1792 年的斯特拉斯堡。猫的夜行和对白是虚构情节。结算后可自选三张乐谱史料，来源记录在 public/rouget/sources.txt。

WASD 或方向键移动，A/D 直接横移，Shift 冲刺，空格按下即小跳、按住延长跳程。触屏用左侧摇杆和右侧跳跃键。V 切换猫眼，Esc 暂停。到达金色屋檐时松开方向也能向前跳。长缺口可走左边木架。按顺序取回鼓槌、告示、谱纸、三色花结和烛头。落地踩拍恢复体力，摔落扣 7 秒，巡夜人的灯光扣 5 秒，烛头最多补 20 秒。

第三章沿斯特拉斯堡两岸展开。跟随金色路线取回五件信物，完成鼓手、印刷学徒、琴师、母亲、守钟人的委托，再去两岸召集四组合唱。右下角小地图标出任务点和可选的三只幼猫。按 M 或点地图可以停表、查看全部任务，错过路口后可返回当前路口。对话用数字键或点击选择，演奏可以重试。

《马赛曲》使用 [United States Navy Band 的公版录音](https://commons.wikimedia.org/wiki/File:La_Marseillaise.ogg)，片头可试听，结局可播放全曲。Web Audio 另行合成鼓点、琴声、远处炮声、枪声和犬吠。20 句原创法语旁白和对白由 PowerPack SeedAudio 1.5 生成，已分句存入 `src/cat/fr`。法语原文和随当前语言切换的中英译文在 `src/cat/voices.ts`，通关后可逐句回听。

鼓手的十二个音符按 Web Audio 时钟判定。D / K 或 1 / 2 对应低鼓和高鼓，触屏按下即判定。普通档需 8 分，慢速档需 7 分，每 3 次抢拍扣 1 分。印刷铺按河名排铅字，琴师的两小节五线谱可听示范，钟廊分三轮听完再回敲。演奏期间停表，可反复尝试。

运行 `node scripts/cat-standalone.mjs` 可另存独立的 `standalone/rooftops.html`，只含本章，无需本地服务器。需要支持 WebGL2 和 DecompressionStream 的浏览器。运行 `npm run test:cat` 检查跨屋面、变高跳、不同帧率的引导路线通关、互动、计时和幼猫支线。

## 本地运行

使用 Node.js 24 或更高版本与 npm。在项目根目录依次运行以下命令。

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## 第四章

打开 `/lampkeeper/`，点「提灯出发」进入 1453 年的君士坦丁堡。WASD 或方向键移动，Shift 跑，空格跳跃，E 互动，按住 C 护灯。港口可按 X 掉头。V 切换视角，M 展开地图，B 查看行囊，Esc 暂停。手机左手摇杆、右手点击，轻触亮起的动作按钮或玩法面板。进入新段落自动记录进度，存档依赖浏览器本地存储。分段试玩使用独立状态。

正篇从城墙、圣索菲亚到小门。第一幕至少点四盏灯，落石时靠左侧垛口按住 C 或「蹲下」，塔内有顶。第二幕接唱，取两页手稿，选择是否带上书箱。第三幕按住 C 遮灯避开光斑，等人过门，举灯后从船边跳上船。金角湾跳船送信可在「分段试玩」中单独体验。字幕上方标出对白语种。希腊语、意大利语和土耳其语使用现代读音。三张资料图的出处随游戏保存在 `public/lampkeeper/archive/sources.txt`。路线和人物经过戏剧化处理。

标题页「试听」里有伊琳娜的自述、守军的落石预警、迪耶多船长的登船信号三段 Seed Audio 1.0 样音。播放时点「切到原配音」能从头对比同一句。两段配乐都是节选，A 版用于圣索菲亚，B 版供试听。在大殿接唱和对白响起时，配乐会降低音量。其余对白沿用原有的本地合成音。两句希腊语中「十四」和「石头」的发音仍需复核。

运行 `npm run build` 后可直接用浏览器打开 `standalone/Time-Traveler-IV.html`。第四章单文件不需要启动服务。

## 终章 · 2026 · 深圳

《山海连城》从西乡出发，带敦敦骑到欢乐港湾。全程 6 公里，约 7–8 分钟。进入 /shanhai/ 直接游玩。左右方向键交替踩踏，A、D 转向，Q、E 换挡，S 刹车，W 提车，空格按铃，F 连按两次指给她看，V 切换视角。触屏有对应按钮。点挡位数字可切换自动变速，仍需交替踩踏。点击暂停可查看操作。

开发和验收见 [终章说明](scripts/shanhai/README.md)。`npm run test:shanhai` 已接入 `npm test`。终章有 72 句普通话对白（敦敦 55 句、爸爸 17 句），8 句路人对白仅显示中英字幕。音乐与现场环境声会在对白时降低音量。

## 五章离线试玩

在仓库根目录运行 `npm run build`，再运行 `node scripts/trilogy.mjs`。浏览器直接打开 `standalone/Time-Traveler.html`。目录、五章、已录制的台词和游戏内图册均打包在同一个文件中。外部史料链接仍需联网。需要支持 WebGL2 和 DecompressionStream 的浏览器。

如需同时导出独立终章，用 `node scripts/trilogy.mjs standalone/Time-Traveler.html standalone/Shanhai.html`。

前三章和终章共用 `src/render/clouds.ts` 的云形与 `src/render/print.ts` 的纸纹、描边。第一章保留雪雾和法线描边。城市使用已有颜色和深度缓冲，冰面和运河无需为描边重复渲染。第二章低画质直接渲染。第三章的表面坐标由 `src/cat/course.ts` 提供，修改屋面、桥和钟廊时同步检查角色脚底、阴影和落点。

## 发布

本项目使用官方 cf CLI 1.0.0-beta.12 与对应的 Build Output v0。构建包由锁文件固定，无 Wrangler 依赖。升级 cf 时请同步升级 @cloudflare/config 和 @cloudflare/build-output-utils，并先做预检。部署到 cloudflare.config.ts 中的独立静态资源 Worker。自定义域名为 <https://time-traveler.chengshu.space/>。

```sh
npm run build
node scripts/package.mjs
cf deploy --prebuilt --dry-run
# 确认目标账户与 Worker 后发布
cf deploy --prebuilt
```

## 增加章节

1. 在 chapters.json 中添加唯一的英文路径 id、年份 year、中文和英文的地点 place、标题 title、简介 story，以及图片数量 frames。
2. 增加同名目录及 index.html，引用该章入口脚本。放入至少两张 public/stills/{id}-{序号}.webp，序号从 0 开始。第 0 张为主画面。其余图片可在 public/frames 下提供同名 244 像素宽缩略图，缺省时使用原图。
3. 在章节主页与暂停菜单提供 /#{id} 链接。构建会自动加入选章列表、球面和多页入口。运行 npm test 和 npm run build，检查两个方向的触控、键盘、返回路径与陌生路径 404。
