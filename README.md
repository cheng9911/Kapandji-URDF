# Kapandji URDF

**灵巧手拇指对掌测试工具** · Import a five-finger hand, inspect opposition poses and export joint trajectories and video locally.

导入 URDF、模型目录或 ZIP，检查接触点，计算 0–10 档几何可达性。三维回放、实时关节角、逐档间隙、CSV / JSON 轨迹和视频录制在同一页面完成。模型与计算留在本机，无需 ROS、GPU 服务器或云端账号。

![使用内置 Open Five 示例的三维对掌测试界面](docs/preview.png)

## 快速开始

建议用 Python 3.12、[uv](https://docs.astral.sh/uv/) 和支持 WebGL 的桌面 Chrome。首次启动需要联网安装依赖。已在 Linux x86-64 测试。

```bash
git clone https://github.com/cheng9911/Kapandji-URDF.git
cd Kapandji-URDF
uv run --frozen --no-dev app.py
```

打开 [http://127.0.0.1:8769](http://127.0.0.1:8769)。端口冲突时追加 `--port 8790`。先试内置 [Open Five](examples/open_five.urdf)，也可用它验证自己的安装。示例由 [generate.py](examples/generate.py) 生成，使用简单几何体，预载评分来自同一个求解器。首次进入无需等待重新求解。

**English quick start.** Run the three commands above, open the local URL, and choose **导入 URDF** (Import). Select a folder or ZIP with referenced meshes. Confirm the palm and five distal links in thumb-to-little order. Click **载入并预览** (Preview), inspect the blue landmarks and choose **开始评分** (Evaluate). Click a level to replay it, **下载关节轨迹** to export joint samples or **录制视频** to record the viewport. This is a geometric estimate. Verify channel mapping, limits and calibration before hardware use.

## 导入自己的模型

1. 选择包含 URDF 和 meshes 的**共同父目录**或 ZIP。自带基础几何体时单选 URDF 即可。多份 URDF 可在文件列表里切换。文件只发送到本机服务，临时目录在正常关闭服务时清理。请仅在本机使用可信的模型。
2. 选择手掌基座和五指末节。自动识别参考命名及树结构。末节选有几何体的连杆，避免选择空的 tip 坐标系。五指应从掌部的五条独立分支伸出。手腕及前臂不会参与运动。
3. 切换各档核对蓝色目标点。可以旋转或放大，选择“本档目标”或“拇指尖”，点“重标触点”后选中外壳表面。重标后需要重新求解。测其他手时可用左上角下拉框切回当前页面已载入的模型。
4. 选择搜索精度，点击“开始评分”。计算后可切换接触容差，查看哪些档位对容差敏感。选中某档，拖动时间轴查看各关节值、限位和 mimic 来源。选择连播时，各档之间先回到张开位。录制完成后可以播放视频或下载 WebM，具体编码由浏览器决定。
5. “下载评分报告”保存 URDF 哈希、映射、标记、各档间隙、两侧局部最近点、张开位、途经位和末态关节角。局部点单位为 mm，角度为 rad，关节顺序见 joints。报告不含网格。

支持带限位的 revolute、fixed、线性 mimic（含偏置）、STL、OBJ、内嵌网格 GLB、box、cylinder、sphere。优先使用 visual，连杆无 visual 时使用 collision。支持相对路径和可在上传文件里唯一定位的 package:// 路径。URDF 使用米和弧度。上传总量和解压数据均限制为 240 MiB。Xacro 需先展开。暂不支持闭链、平移关节、无界旋转关节、DAE 或运行中更换传动模型。起始状态为独立关节零位投影到可行区间，要求接近张手并且不发生被检测的自碰撞。

### 可选的本地模型库

已能自动映射的手可提前求解。将网格放在 URDF 所在目录或子目录中，执行以下命令，再启动或重启服务。第二个参数为唯一名称，已存在时不会覆盖。

```bash
uv run --frozen --no-dev prepare.py path/to/right_hand.urdf MyHand --mode standard
```

模型副本和结果保存在被 Git 忽略的 `.local/library/MyHand/`。移除整个子目录可从列表中删除对应模型。网页普通导入仅在当前会话内保留。

## 分数如何计算

参考 [HandLab-Kapandji 分档](https://github.com/thinkexist1989/HandLab-Kapandji/tree/507ed52cae1b8fca02e79ba45d064b6cc18f4b0d)。机器人触点、容差和解算方法由本项目定义。

| 档位 | 目标 |
|---|---|
| 0 | 食指近节桡侧，参考位 |
| 1–2 | 食指中节、远节桡侧 |
| 3–6 | 食指、中指、无名指、小指尖 |
| 7–9 | 小指 DIP、PIP 与指根掌侧 |
| 10 | 小指侧的远侧掌横纹近似位置 |

从第 1 档起连续累计，跳过某档后再通过不增加得分。默认容差 1 mm。“—”表示未找到可用路径。失败不能证明机械上不可达。除精确匹配的三种右手 URDF 外均自动推断掌侧和标记，指节数量、轴向、初始姿态和表面位置都可能影响结果。

- 在限位和 mimic 约束内求解拇指与目标指，其他手指保持初始位。快速、标准、深入分别用 4、10、24 个初值。标准及深入模式对部分难达目标增加差分进化搜索。
- MuJoCo 凸包初筛，FCL 计算局部三角面之间的间隙。以拇指尖和目标为中心，用半径 10 mm、8 mm 的内接多面体裁剪网格。每条候选轨迹按两段直线路径检查 41 个姿态，标准和深入模式检查 161 个姿态。
- 相邻、相隔一节等装配处的网格对有排除项，具体见 hand.py 和 solver.py。离散检查不能证明连续无碰撞。未验证指腹朝向、主动旋前、摩擦、出力、腱绳、加速度或控制器。结果用于运动学比较，不作为临床或实机性能认证。

## 轨迹与硬件适配

默认下载独立关节，另可选包含 mimic 的全关节。每档都能导出单程，包括未通过档位的接近姿态。批量导出包含所有通过档位（含跳档，不含 0 档），每档往返。CSV 的第一列为相对时间秒，第二列为目标档位，其余列为按名称排列的关节角。JSON 保存 columns、samples、关节映射、单位、URDF SHA-256、实际时长、采样率及缺失速度限制的关节。

- 默认 50 Hz、弧度、单程 3 秒。时间轴播放采用固定 3 秒基准。导出将两段 smoothstep 插值的峰值速度与每个正的 URDF velocity 比较，必要时增加单程时长并向上对齐到偶数个采样间隔。视频只用于展示，控制时间以数据文件为准。
- 可设置独立关节的列顺序、方向与零偏。换算公式为 `q_out_rad = sign * q_urdf_rad + offset_deg * π / 180`，最后按选择转换为度或弧度。全关节模式保留 URDF 坐标。
- **没有直接下发控制指令。** 独立关节不一定对应电机。使用前要核对硬件协议、传动耦合、关节名、编码器零位、方向、单位、初始姿态，以及控制器的速度、加速度和限位要求。缺失的速度上限不会自动补全。

## 验证与依赖

```bash
uv run --frozen python -m pytest -q
node tests/motion.mjs
# 可选浏览器测试，另一个终端先启动 app.py
uv run playwright install chromium
uv run python tests/browser.py
```

前端使用本地 [Three.js](static/vendor/three.LICENSE.txt) 与 [Geist](static/vendor/geist.LICENSE.txt)，无需 npm 构建。三款商业手的 URDF 和网格均未随仓库分发。
