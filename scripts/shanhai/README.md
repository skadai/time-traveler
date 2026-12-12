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
