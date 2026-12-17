# NoteFly 音符飞行家 2.3 · 小岛音乐会

这是一个中英双语音乐游戏，提供听音冒险、弹唱挑战、乐谱闯关与识谱竞速。浏览器在本机合成声音、分析麦克风音高、解析乐谱并保存练习记录。无需账号和后端。

## 如何试玩

用桌面浏览器打开 `dist/NoteFly.html`，或者访问部署好的网页。建议通过 HTTPS 网页使用麦克风与 MIDI。部分移动端文件预览工具不会执行网页脚本。

### 切换语言 · English quick start

默认显示中文。点击右上角的“EN”或“中文”即可切换界面语言。切换时保留当前题目、接龙步骤、已弹的音组和角色。语言偏好会保存在当前浏览器中。导入的文件名、音符与原谱保持原样。

Open `dist/NoteFly.html` in a browser and tap **EN** at the top. Switch back with **中文**. You can change language mid-round. Tap your musician to pick one of eight companions, then select **Confirm**. Use **Listen** for ear training, **Sing** to match a pitch, **Scores** for piano and sheet music, and **Race** for sight reading. On the adventure map, try Echo Valley to repeat the sequence with the left and right arrows. Get all eight questions right in Sky Cup for a champion badge.

### 选择音乐伙伴

在听音冒险或弹唱挑战中，点击草地上的伙伴或旁边的换人图标。选一个喜欢的角色，或者点“随机选择”，然后按“选好了”保存。点关闭按钮或按 Esc 放弃变更。旧版用户会沿用之前的左侧角色。

共有 8 位原创音乐伙伴，包括章鱼泡泡、卷毛狗朵朵、黄鸡啾啾、恐龙芽芽、熊猫团团、橘猫橘子、垂耳兔棉棉和柯基麦麦。选中的伙伴也会出现在乐谱标题旁，担任竞速里的我方飞行员。点乐谱页的头像可以更换伙伴。识谱竞速中可点飞机选择己方与对手角色，交换座位后按“一起出发”确认。

打开选角窗口会暂停竞速，停止示范和麦克风，保留已完成的题目或音组。浏览器关闭存储权限时，选择只在当前会话中有效。系统启用“减少动态效果”时会关闭动画。

### 听音冒险

点绿色播放键，听伙伴演奏。伙伴旁的音符气泡会用 1 和 2 标记两段声音。听完再选择答案。空格键可播放或重听，左右方向键可答题。点关卡名打开地图，可以自由选关。齿轮可以改变难度、音色、速度与自动继续选项。答错时可以重听，结算时可单独再练本局错题。

| 关卡 | 玩法 |
| --- | --- |
| 1–5 云朵岛至极光城 | 依次练习音高异同、升降、旋律、节奏和混合挑战。 |
| 6 鸣钟港 | 比较同音高的两个音，判断第二个更长还是更短。 |
| 7 珊瑚礁 | 辨认两次使用的乐器音色是否相同。 |
| 8 和弦林 | 辨认两个和弦是否一致，难度决定同时响起 2、3 或 4 个音。 |
| 9 闪电峡 | 比较两组四拍的速度。 |
| 10 月牙湾 | 以第一个大三和弦为参照，判断第二个是大三和弦还是小三和弦。 |
| 11 回声谷 | 左箭头对应低音 C4，右箭头对应高音 G4。听完后按左右键复现 3 至 5 步。重听会清空本题输入。 |
| 12 天空杯 | 每局 8 种题型，最后一题为记忆接龙。全对可在飞行记录中获得冠军徽章。 |

每关八题，答对四题、六题、八题分别获得一至三颗星。答对六题即可在结算页前往下一关。地图共 36 颗星，加上弹唱挑战共 39 颗。只累计各关最高星数，复练错题不加星。收集 3、7、12、21、30 颗星可依次解锁新涂装。点结算页奖励或进入“飞行记录 → 飞机涂装”换装，在识谱竞速中使用。

### 弹唱挑战

点击“开启麦克风”并允许访问，戴上耳机听完示范，再跟唱一个长音或用乐器弹一个单音。程序对稳定音高做判断，默认允许相差整八度。在设置中开启“精准八度”可以收紧标准。低音示范适合低声部。

识别基于单音的 YIN 音高估计，A4 为 440 Hz。音频不上传、不录制。噪声、混响与多音叠加会影响结果。和弦请使用乐谱闯关里的 MIDI 输入。切换模式、打开弹窗或隐藏页面后会关闭麦克风。如需继续，请重新开启。

### 乐谱闯关

内置 10 关。前五关练习双音、三和弦、单声部乐句、和弦接力与双手合奏。后五关为低音跳跃、黑白阶梯、和弦转位、月光分解和天空合奏。黄色框表示当前要弹的音组。可听整句、单独听当前音或打开提示查看琴键。宽乐句和键盘可以横向滚动。

1. 点击“导入乐谱”，选择多页 PDF 或一张、几张乐谱图片。可直接用 `tests/fixtures/Flight.pdf` 体验。两页共 24 组，默认分为 3 关。
2. 在校对页对照原谱，逐页试听和修改音符。使用空格区分先后顺序，加号连接同时按下的音。示例为 `C4 D4 E4 C4+E4+G4 F#4 Bb3`。空白页或封面可输入一个短横线跳过。
3. 选择每关 4、6、8、12 或 16 组，或选“每行一句”，按乐句换行。每页从新关开始。
4. 点击“生成关卡”。可用屏幕钢琴逐个点选和弦中的音，也可以连接 MIDI 键盘。示范按等间隔播放。系统根据音高、八度、和弦及演奏顺序判定，不考核节奏速度。
5. 通过“选关”切换内置练习和最近一次保存的导入谱。导入新谱并生成关卡会替换最近保存的谱和对应进度，请保留原始文件。

自动识谱适合清晰、水平的印刷五线谱，使用谱线检测与符头匹配，支持常见高低音谱表和对齐的双谱表。复杂织体、倾斜照片、手写体、调号、临时升降号和无符干音符可能有漏识或误识。请在生成前校对。休止、音符时值、延音与反复记号不自动还原。可手动录入升降音，等音按同一钢琴键处理。简谱和六线谱不适用于自动读取。

### MIDI

推荐在支持 Web MIDI 的桌面 Chrome 或 Edge 使用。先接入电子琴，再点击“连接 MIDI”并授权。以中央 C 为 MIDI 60。乐谱闯关按实际音高、八度和同时按下的键判分。先按住和弦的一个键，再补齐其他键也能通过。进入下一组前要先松开上一组的琴键。控制器松键信号包括 Note Off 和力度为零的 Note On。演奏时请关闭键盘移调。

### 识谱竞速

保留第一版玩法。选中屏幕音名或按数字 1 到 7、字母 C 到 B。点谱面试听，暂停后可查看规则。首次作答时开始比赛。谱号菜单可选择音符范围，设置里可切换自由练习、显示方式或连接 MIDI。答错或使用提示的音会进入错音本，独立答对两次后移出。

### 数据与权限

听音和识谱分别保存最近 30 局。关卡、偏好存在 localStorage，最近一份导入乐谱与页面预览存在 IndexedDB。浏览器禁用本地存储时只能在当前页面练习。清除网站数据、切换浏览器或网址后记录不会同步。MIDI 和麦克风仅在点击相应连接按钮后请求授权。

## 运行和构建

使用 Node.js 24 和 npm，在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

开发服务器默认使用端口 3000。停止开发服务后可构建并预览生产版本。

```sh
npm run build
npm run preview
```

如需在指定预览域名下运行 Vite，在本机 .env.local 设置 NOTEFLY_HOST 为该主机名。正式部署时将 dist 目录放在静态站点根目录。HTTPS 或 localhost 可启用 Service Worker。首次访问完成缓存后可离线重载。dist/NoteFly.html 自带字体、图形和 PDF 解析模块，可脱离 HTTP 服务器使用。

## 测试

```sh
npm test
npm run test:adventure
npm run test:score
npm run test:crew
npm run test:ui
npm run test:offline
npm run test:bilingual
npm run test:chain
```

第一条命令运行 18 项逻辑测试。后七条使用 Playwright 与本机 Chromium，启动正式版预览后再运行。CHROMIUM 环境变量可指定浏览器可执行文件，默认使用 /usr/bin/chromium。麦克风采用合成音频流，MIDI 采用模拟设备与真实消息格式。测试不代表所有实体设备和浏览器均兼容。

## 源码与授权

- src/Language.tsx 与 src/english.ts 负责界面翻译和语言偏好。src/expansion.css 负责新关卡及双语界面的布局。
- src/Crew.tsx 和 src/Pilots.tsx 负责选角、搭档保存和角色造型。src/Islands.tsx、src/crew.css 和 src/theme.css 提供地图、动作和界面主题。
- src/Adventure.tsx 负责听音游戏，src/meadow.css 和 src/art 提供小岛场景、伙伴图集和横竖屏布局。src/Aviators.tsx 定义识谱竞速的飞机配色和涂装预览。
- src/ear.ts、src/earAudio.ts、src/pitch.ts、src/useSinger.ts 负责出题、播放和音高判分。
- src/Journey.tsx、src/SheetMusic.tsx、src/score.ts 和 src/midi.ts 负责整谱闯关、和弦与键位判定。
- src/files.ts 和 src/recognize.ts 负责本地导入、PDF 渲染和图像识谱。
- src/game.ts、src/Music.tsx、src/Plane.tsx 和 src/Sky.tsx 保留识谱竞速玩法。
- scripts/package.mjs 生成单文件、缓存清单及许可声明。字体、音乐符号、PDF.js 等依赖的声明见 dist/NOTICES.txt 与 public/Bravura-LICENSE.txt。大标题使用站酷快乐体子集，来自 @fontsource/zcool-kuaile 5.3.1，许可见 public/ZCOOL-LICENSE.txt。
