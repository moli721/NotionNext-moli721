<div align="center">

# 陌灬离的博客

心之所向，素履以往

在 Notion 里写文章，自动发布成博客。基于 [NotionNext](https://github.com/notionnext-org/NotionNext) 4.11 二次开发，主题是自己写的 **moli**。

[在线访问](https://notion-next-moli721.vercel.app/) · [相册](https://notion-next-moli721.vercel.app/album) · [我的装备](https://notion-next-moli721.vercel.app/equipment) · [关于](https://notion-next-moli721.vercel.app/about)

</div>

## 和原版 NotionNext 有什么不同

- **新主题 moli**（`themes/moli`）：以 heo 主题为底，设计参考 [AnZhiYu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu)，多了相册、装备、音乐馆、追番、说说、友链、关于这些专属页面，首页和侧栏也重新做了。站点默认就用这个主题。
- **核心代码只改了一处**：`lib/utils/post.js` 补了两行漏掉的 import。原版开启 AI 摘要后会构建失败，修复已经提给上游（[#4641](https://github.com/notionnext-org/NotionNext/pull/4641)），还没合并。
- **其他定制都不在代码里**：放在 Notion 的「配置中心」，比如评论、AI 摘要、文章页随封面变色、顶部胶囊菜单（见下面「站点配置」）。

## moli 主题

### 全站

- **顶栏**：往下滚动时，中间显示当前页面或文章标题，鼠标移上去变成「回到顶部」按钮。
- **资料卡**：流动渐变底，圆形头像慢慢转，右下角有状态表情；鼠标移上去换成自我介绍。底部是名字、签名和 GitHub、Bilibili、主页三个按钮。
- **公告**：资料卡下面的公告卡片，内容在 Notion 里的「公告」页直接改。
- **首页**：文章列表上方轮流显示最新几条说说；浏览器标签页标题是「陌离 - 心之所向，素履以往」。
- 白天、黑夜两种模式都做了适配，系统开了「减少动态效果」时会关掉大部分动画。

### 专属页面

在 Notion 文章库里建一个 `type=Page` 的页面，`slug` 填下面的名字，就会用对应的版式显示。数据都在页面里的内嵌数据库里，改 Notion 就行，不用改代码。

| 页面 | 网址 | 是什么 |
|---|---|---|
| 相册 | `/album` | 瀑布流照片墙，设计参考 Sooty 图库。可以按相册、颜色（自动分析照片主色）、关键词筛选，按日期排序或随机打乱；右侧信息面板显示主色色块、直方图；点开全屏看大图，可以放大、左右翻页 |
| 我的装备 | `/equipment` | 设计参考 [kaanarici.com/objects](https://kaanarici.com/objects)。透明背景的产品图卡片，按分类筛选、按价格排序，点开看详情 |
| 音乐馆 | `/music` | 玻璃卡片风格的歌单页，带全屏滚动歌词、进度条拖动，手机锁屏也能控制；会员歌和只能试听的歌会自动标出来并跳过 |
| 追番 | `/bangumi` | 读 [Bangumi 番组计划](https://bgm.tv/) 上的公开收藏，按动画、书籍、游戏和在看、看过、想看分栏 |
| 说说 | `/essay` | 短动态，按时间倒序 |
| 友链 | `/links` | 按分组显示朋友的网站 |
| 关于 | `/about` | 个人介绍卡片、最近在看的番，加上页面正文 |

这些页面的键盘操作和读屏也照顾到了：弹窗会把焦点留在里面，关闭后回到原来的位置。

## 站点配置（在 Notion 配置中心，不在代码里）

| 功能 | 说明 |
|---|---|
| 评论 | Twikoo（填昵称邮箱就能评论，后端部署在 Cloudflare Workers）和 Giscus（GitHub 讨论区）两个标签 |
| AI 摘要 | 文章页顶部的「AI 智能摘要」，由一个 Cloudflare Worker 生成 |
| 文章页配色 | 文章页顶部背景、按钮等颜色跟着封面主色变，切换时平滑过渡 |
| 顶部菜单 | 胶囊样式的菜单和横向弹出的子菜单 |
| 访问统计 | Vercel Web Analytics 和访问量计数 |

## 部署

和原版 NotionNext 一样，推荐用 Vercel：

1. Fork 或复制这个仓库，在 Vercel 里导入。
2. 设置环境变量 `NOTION_PAGE_ID`，填你自己 Notion 博客数据库所在页面的 ID。
3. 想用 moli 主题，在 Notion 配置中心把 `THEME` 设成 `moli`（或者设环境变量 `NEXT_PUBLIC_THEME=moli`）。
4. 推送到 `main` 分支会自动部署。

Notion 数据库的结构和更多配置项，见 [NotionNext 文档](https://notionnext.tangly1024.com/)。

## 本地开发

```bash
yarn install
# .env.local 里写 NOTION_PAGE_ID=<你的页面 ID>
yarn dev
```

打开 http://localhost:3000 。如果 Notion 里新建的页面本地打不开，删掉 `.next/cache/notion` 再启动。

## 跟进上游

这个仓库保留了 NotionNext 的完整提交记录，可以随时合并上游的更新：

```bash
git remote add upstream https://github.com/notionnext-org/NotionNext.git
git fetch upstream
git merge upstream/main
```

主题代码都在 `themes/moli`，上游没有这个文件夹，合并时不会冲突。

## 致谢

- [NotionNext](https://github.com/notionnext-org/NotionNext)（作者 [tangly1024](https://github.com/tangly1024)）和它的 heo 主题
- 设计参考：[AnZhiYu](https://github.com/anzhiyu-c/hexo-theme-anzhiyu)、Sooty 图库、[kaanarici.com/objects](https://kaanarici.com/objects)。AnZhiYu 是 GPL 协议，这里只参考了设计，没有使用它的代码

## 许可

[MIT](LICENSE)，沿用 NotionNext 的许可。
