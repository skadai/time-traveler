# 山海连城

资源从仓库根目录生成。使用 Blender 5.2.1 的后台模式运行以下命令。

    blender -b --factory-startup --python-exit-code 1 -P scripts/shanhai/sculpt.py

studio.py 沿用南极营地的切面、扫掠和环境遮蔽烘焙方法。sculpt.py 建立自行车、座椅和关节部件，span.py 生成道路构件。最终资产是有顶点色的压缩 GLB，随 JS 内联。
三维坐标单位为米，Y 向上，前进方向为 −Z。车轮半径 0.343 米，曲柄长 0.163 米。纵向里程压缩 3.3 倍，路面横向及角色保留原比例。

    npm run dev
    npm run test:shanhai

进入 /shanhai/?play 进行试骑。额外参数 km=0.8、view=1（前视）或 view=2（侧视）。普通入口不暴露调试数据。

bay.py 制作攀岩墙、轿厢、摩天轮、动植物与运动设施。输入只用仓库里的建模脚本，实际照片、视频用来核对场景，不参与打包。
shore.ts 在运行时画出 360° 前海天际线，太阳、倒影、夜色和云层用球面方向采样。paint.ts 画桥墩壁画和接触阴影。coast.ts 根据里程放置地标、28 个轿厢及路人。
/shanhai/?ending=1&pen=mosquito 打开日记看轿厢留影，多张照片时点击单张放大。/shanhai/?play&req=climb 按金色节拍点岩点，第二轮顺序会改变。捏车胎后走近道的扎胎概率从 40% 降到 24%。

## 操作与验收

- 正常路由为 /shanhai/。调试用 /shanhai/?play&km=4.82&clock=18:28 ，其它参数见 docs/final-chapter/acceptance.md。只有调试时能从 window.__shanhai 查看 state、view.renderer.info 和 score.status。背景标签页暂停，回到前台点继续。默认视角跟车，V 切前视及侧视。
- 桌面尺寸 1280×720，移动端模拟竖屏 390×844 和横屏 844×390。六段采样点为 0.205、1.65、2.856、3.814、4.82、5.69 公里。每处预热 5 帧、采 24 帧。取 renderer.info.render.triangles 和 calls，帧率只代表运行浏览器的设备。连续 90 帧平均低于约 29 FPS 时会调低像素密度，停用高开销的后处理。
- 第一张选章封面在 /shanhai/?play&km=4.84&view=1&clock=18:13 。顺序预览地点为 0.101、1.59、2.845、3.854、4.82、5.67 公里和第三个结局。在 1440×900 取游戏画面并隐藏 UI，cwebp -q 85 -resize 1120 0 输出 stills，非封面用 -q 76 -resize 420 0 输出 frames。
- 音乐和声效由 Web Audio 在第一次操作时解锁。桥下启用短延迟，连击叠加鼓点，轿厢换钢琴。暂停和静音不改变游戏设置。
- 普通话录音为可选本地资源。取得试音授权后再将 X01、X08、X17、X37、X38 的 MP3 文件按编号放入 src/shanhai/mandarin/，使用 /shanhai/?audition 逐条播放。确认声音后再决定后续录制。未放录音时只显示两行字幕，不调用付费服务。
