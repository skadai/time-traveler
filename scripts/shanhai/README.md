# 山海连城

资源从仓库根目录生成。使用 Blender 5.2.1 的后台模式运行以下命令。

    blender -b --factory-startup --python-exit-code 1 -P scripts/shanhai/sculpt.py

studio.py 沿用南极营地的切面、扫掠和环境遮蔽烘焙方法。sculpt.py 建立自行车、座椅和关节部件，span.py 生成道路构件。最终资产是有顶点色的压缩 GLB，随 JS 内联。
三维坐标单位为米，Y 向上，前进方向为 −Z。车轮半径 0.343 米，曲柄长 0.163 米。纵向里程压缩 3.3 倍，路面横向及角色保留原比例。

    npm run dev
    npm run test:shanhai

进入 /shanhai/?play 进行试骑。额外参数 km=0.8、view=1（前视）或 view=2（侧视）。普通入口不暴露调试数据。
