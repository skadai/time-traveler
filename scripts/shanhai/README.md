# 山海连城

资源从仓库根目录生成。使用 Blender 5.2.1 的后台模式运行以下命令。

    blender -b --factory-startup --python-exit-code 1 -P scripts/shanhai/sculpt.py

studio.py 沿用南极营地的切面、扫掠和环境遮蔽烘焙方法。sculpt.py 建立自行车、座椅和关节部件，span.py 生成道路构件。最终资产是有顶点色的压缩 GLB，随 JS 内联。
三维坐标单位为米，Y 向上，前进方向为 −Z。车轮半径 0.343 米，曲柄长 0.163 米。纵向里程压缩 3.3 倍，路面横向及角色保留原比例。

    npm run dev
    npm run test:shanhai

进入 /shanhai/?play 进行试骑。额外参数 km=0.8、view=1（前视）或 view=2（侧视）、view=3（第一人称）。普通入口不暴露调试数据。

bay.py 制作攀岩墙、轿厢、摩天轮、动植物与运动设施。输入只用仓库里的建模脚本，实际照片、视频用来核对场景，不参与打包。
shore.ts 在运行时画出 360° 前海天际线，太阳、倒影、夜色和云层用球面方向采样。paint.ts 画桥墩壁画和接触阴影。coast.ts 根据里程放置地标、28 个轿厢及路人。
/shanhai/?ending=1&pen=mosquito 打开日记看轿厢留影，多张照片时点击单张放大。/shanhai/?play&req=climb 按金色节拍点岩点，第二轮顺序会改变。捏车胎后走近道的扎胎概率从 40% 降到 24%。

## 操作与验收

- 上推左下圆形摇杆前进，推得越远骑得越快。斜推可转向，松手滑行，下拉刹车。默认自动换挡，按加减挡切为手动，点挡位切回自动。电脑方向键和 WASD 等效，J 提车，空格按铃，F 指给她看，Q / E 减挡和加挡。
- 擦到路边时，车会向内让出约 30 厘米，持续顶住同一侧只减速一次。松开转向继续前进就能脱离，停车后也可以只向路内推摇杆或按方向键挪车。S 弯中脱离护栏后，车会沿弯道前进，直到再次转向或出弯。
- `?play&km=0.15` 起步后接近黄线，点提车越过第一道坎。`?play&km=3.79` 推到红灯处再下拉，停稳进入接唱。松手、取消触摸、暂停、切后台、打开地图和背包后，前进输入都应归零。

- 正常路由为 /shanhai/。调试用 /shanhai/?play&km=4.82&clock=18:28 ，其它参数见 docs/final-chapter/acceptance.md。只有调试时能从 window.__shanhai 查看 state、view.renderer.info 和 score.status。背景标签页暂停，回到前台点继续。默认跟车，V 或背包旁的视角键依次切至第一人称、前视、侧视，再回到跟车。
- 桌面尺寸 1280×720，移动端模拟竖屏 390×844 和横屏 844×390。六段采样点为 0.205、1.65、2.856、3.814、4.82、5.69 公里。每处预热 5 帧、采 24 帧。取 renderer.info.render.triangles 和 calls，帧率只代表运行浏览器的设备。连续 90 帧平均低于约 29 FPS 时会调低像素密度，停用高开销的后处理。
- 第一张选章封面在 /shanhai/?play&km=4.84&view=1&clock=18:13 。顺序预览地点为 0.101、1.59、2.845、3.854、4.82、5.67 公里和第三个结局。在 1440×900 取游戏画面并隐藏 UI，cwebp -q 85 -resize 1120 0 输出 stills，非封面用 -q 76 -resize 420 0 输出 frames。
- 音乐和声效由 Web Audio 在第一次操作时解锁。桥下启用短延迟，连击叠加鼓点，轿厢换钢琴。暂停和静音不改变游戏设置。
- 父女普通话台词使用 `src/shanhai/mandarin/` 内按编号命名的 MP3。打开 `/shanhai/?audition` 可以逐条试听 X01、B01、X02、X37、B13。只将游戏台词放入该目录。参考录音和源视频不进入代码库或游戏。未配音的句子保留双语字幕，游戏运行时不调用合成服务。
- 开场点「一起出发」，扣好头盔、按住捏车胎一秒，随后点「出发」。快速操作时也应按顺序听完敦敦的问题、爸爸的回答和「出发！」，不影响摇杆操作。摩天轮结局里，在敦敦问起家里的灯时立即点「指给她看家里的灯」，确认问答衔接、双语字幕和静音。

## 前轮和声音

`Frame` 保留车架与儿童座椅。`Steering` 绕倾斜的转向轴偏转，前轮在其下独立滚动。手掌和车铃的位置使用同一变换。低速与高速的最大偏角分别为 25° 和 8°。起步到平路基础速度用时约 3.2 秒。路边的反光道钉、视角和骑手姿态提供速度参照。

`src/shanhai/field/` 保存从 Freesound 公开的高质量预听文件剪出的单声道 MP3。下表每段原录音均标注 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。截取后做高低通、响度调整和循环交叉淡化，飞机为一次性播放。采样率 24 kHz，码率 64 kbps。游戏运行时不访问素材站。原作者及链接保留如下。

| 文件 | 场景与原始取段（秒） | 原始录音 |
| --- | --- | --- |
| surf.mp3 | 海边，36–55.3 | [amholma · Gentle Waves – Quiet Beach](https://freesound.org/people/amholma/sounds/376795/) |
| plane.mp3 | 桥下飞机，0–15 | [h.prestwood · Plane flying overhead](https://freesound.org/people/h.prestwood/sounds/865941/) |
| river.mp3 | 西乡河，5–22 | [fran_marenco · River water swirls 1](https://freesound.org/people/fran_marenco/sounds/796431/) |
| kids.mp3 | 攀岩墙和滑梯，44–60.05 | [mihnelis · Children playing in the park](https://freesound.org/people/mihnelis/sounds/868247/) |
| wind.mp3 | 行车风声、前海迎风段，6–24.5 | [Simon Spiers · Stormy winds through the trees](https://freesound.org/people/Simon%20Spiers/sounds/502523/) |
| crowd.mp3 | 摩天轮广场，19–37 | [Lenguaverde · Chinese speaking crowd](https://freesound.org/people/Lenguaverde/sounds/401906/) |
| chain.mp3 | 自行车链条，3.5–7.77 | [Rudmer_Rotteveel · Bicycle Pedalling Rolling Braking_01](https://freesound.org/people/Rudmer_Rotteveel/sounds/719482/) |

在 `?play` 下操作一次，`window.__shanhai.score.status.recordings` 应变为 7。飞机和声像共享飞行时间，指认飞机不会重播。西乡河保持顺风加挡，4.47–4.94 km 的海风增强。路边录音随距离淡入淡出，风声和链条声跟随速度与踏频。

## 路边场景复测

- 打开 `?play&km=0.085&view=2`，从侧面观察。脚踏在后侧上升，越过最高点向车头走，在前侧向下踩。两只鞋始终跟随各自的脚踏。松杆滑行时车轮继续向前转，双脚停在松杆时的位置。对向骑手已经整车转向，轮转方向以各自车头为准。

- `?play&km=0.216`，在跑道横坐标 3.18 处直骑。交会时跑者先蹬地侧移，错身后开始走路。以 7、18、30 km/h 起始速度，各测试三种相对横向位置，见 `scripts/check-shanhai.mjs`。
- `?play&km=1.515`，左侧能看到西乡河口、拱桥、浅滩和流动的水面。桥和对岸小岛由 `bay.py` 制作。河面和桥影由 `parks.ts` 绘制。
- `?play&km=2.802`，右侧有滑梯、彩色攀爬架、双人秋千和四个孩子。两副秋千从横梁铰点摆动，孩子的手拉着绳，另外两个孩子沿场边追球。
- `?play&km=5.165`，新人和同伴在步道外的花拱门旁。骑行镜头向右看，合影使用单独取景。两者都要复测。

正面交会后跑者向跟车镜头的另一侧退出。斜向交会时，额外检测镜头与跑者的水平间距。跟车镜头下，距离从 2.85 米缩小至 1.55 米时，跑者平滑淡出。第一人称的近距范围单独设置，以便仍能看到前方跑者。检查两个方向的擦碰，并确认骑手与车架未随跑者一起变透明。

### 跳台与小鸟

沿路点「抓小鸟」或按 K，收服后豆豆会跟车飞。错过第一处还有机会。红标只标记随地吐痰、开功放唱歌和骑电动车逆行的角色。提示出现时再按 K 或点「投便便」，每次命中加 50 趣味分。逆行电动车靠蓝道左侧迎面而来，正面撞上按摔车扣 8 秒。

运动公园蓝道上有三座跳台，分别位于 2.515、3.090 和 3.370 公里。可以绕开。保持至少 11 km/h，接近时点「空翻」或按 J，也可以刚腾空再按。成功落地加 100 趣味分和 5 点开心值，太晚起翻会颠一下并损失 3 秒。骑行日记会保留单局统计。

用 `?play&km=2.47`、`?play&km=0.25`、`?play&km=1.00`、`?play&km=2.01` 分别快速检查第一座跳台、吐痰、外放和逆行电动车。正常游戏不需要参数。

### 幕后故事

从标题页、结局或骑行日记打开三页相册。翻页可点按钮或按左右键，Esc 关闭，关闭后留在原页。单章和五章离线包都内嵌了相册图片。只保留 `src/shanhai/album/` 下三张没有人脸的风景图。构建时检查每张 WebP 只有图像数据块。不要把拍摄原件或录音放入仓库或发布目录。
