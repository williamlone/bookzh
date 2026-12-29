# 经典小说网

基于 Hugo 的静态在线阅读站，收录中外经典长篇小说，提供首页推荐、分类浏览、书籍目录、章节阅读（上一章/下一章）、书架收藏与阅读记录。当前收录 120 部作品、6 个题材分类，内容由 Z-Blog Access 数据库导出。

## 环境要求

- Hugo 0.165.0 extended（本机为 `v0.165.0 extended windows/amd64`）
- Python 3.x（用于从 MDB 生成 Markdown、重建书籍索引）
- 读取 Access 数据库还需：`pip install pyodbc markdownify`，并安装 **Microsoft Access Driver (*.mdb, *.accdb)** ODBC 驱动（驱动位数须与 Python 位数一致）

## 本地运行与构建

在项目根目录 `E:\hugo\book` 下执行：

```bash
hugo server                              # 本地预览 http://localhost:1313/
hugo --gc --minify --cleanDestinationDir  # 生成静态站点到 public/
```

`--cleanDestinationDir` 会清理 `public/` 中的旧文件，改过书籍 URL 或下架书籍后务必带上。

## 目录结构

| 路径 | 作用 |
| --- | --- |
| `mdb/xiaoshuo.mdb` | 原始 Z-Blog Access 数据库（书名、分类、章节正文的来源） |
| `scripts/zblog2book.py` | 从 MDB 生成章节 Markdown 文件 |
| `scripts/generate_books_json.py` | 扫描 `content/` 自动生成 `data/books.json` |
| `content/<英文书名>/<章号>.md` | 章节正文，一章一个文件，从 `1.md` 连续编号；`1.md` 为内容简介 |
| `data/books.json` | 书籍元数据清单（120 条），首页、分类、卡片、书架、目录均读此文件 |
| `data/categories.json` | 6 个题材的中文名、英文 key 与介绍 |
| `pages/categories/<en>.md` | 分类页定义（`type: "category"`、`cat_en` 与 `url` 对应，访问地址 `/category/<en>/`；分类总览为 `/category/`） |
| `pages/bookshelf.md`、`pages/catlist/index.md` | 书架页与分类列表页 |
| `layouts/` | 页面模板：`index.html`、`_default/section.html`（书籍目录）、`_default/single.html`（阅读页）、`bookshelf/`、`categories/`、`category/`、`partials/` |
| `static/style/`、`static/script/` | 样式与书架/阅读设置脚本 |

## 数据约定

**章节文件** `content/<slug>/<n>.md` 的 front matter 示例：

```markdown
---
title: "永别了，武器 内容简介"
date: 2001-03-03T20:00:00+08:00
slug: "1"
draft: false
url: "/a-farewell-to-arms/1.htm"
categories:
  - "历史小说"
tags:
  - "永别了，武器"
---
```

- `slug` 为章节序号（与文件名一致），模板按数字排序并去掉标题里的书名前缀；`url` 固定为 `/<英文书名>/<章号>.htm`。
- `categories` 为中文题材名（须在 `data/categories.json` 中存在），`tags` 第一项为书名。
- 第 1 章正文以 `作者：作者名（国别）` 开头，空一行后是简介；`generate_books_json.py` 据此提取 `author` 与 `intro`。
- 草稿章节（`draft: true`）会被两个脚本忽略。

**`data/books.json`** 每本书包含 12 个字段：`slug`、`name`、`author`、`category`、`intro`、`chapters`、`words`、`first_chapter`、`last_chapter`、`cover_from`、`cover_to`、`category_en`。其中 `words` 为各章正文去空白后的字符总数；封面渐变色不在内容中，已收录书籍沿用旧值，新书按 `slug` 从站点色板中稳定选取。

## 未来更新小说的方法和步骤

### 常规流程：从 MDB 批量导入/更新

`scripts/zblog2book.py` 的默认参数是 `zblog.mdb` 和 `posts`，本站使用时**必须显式传入数据库路径和输出目录 `content`**。脚本顶部配置区已按本站设置：`CATEGORIES_SOURCE = "tag"`、`TAGS_SOURCE = "category"`，即生成 `categories` = 中文题材、`tags` = 书名，`url` 中的路径段来自 `blog_Category.cate_Intro` 的英文书名 slug 化结果（如 `A Farewell to Arms` → `a-farewell-to-arms`）。

1. **更新数据库**：把新版 `xiaoshuo.mdb` 放入 `mdb/` 目录（或指定其他 `.mdb` 路径）。
   - `blog_Category`：一本书一条记录，`cate_Name` 为中文书名，`cate_Intro` 为英文书名（决定 `content/` 下的目录名和 `/<slug>/` 地址），`cate_Order` 为题材编号（1–6，对应 `blog_Tag` 中的 经典/爱情/冒险/悬疑/奇幻/历史小说）。
   - `blog_Article`：每章一条记录，`log_CateID` 指向所属书籍，`log_Url` 为章节号，`log_Title` 为「书名 第X章」，第 1 章为「书名 内容简介」；`log_Level >= 2` 才会发布。
   - `blog_Tag`：题材编号 → 中文题材名及英文 key/介绍，与 `data/categories.json` 保持一致。
2. **生成章节 Markdown**：

   ```bash
   python scripts/zblog2book.py mdb/xiaoshuo.mdb content
   ```

   输出为 `content/<英文书名>/<章号>.md`，front matter 含 `title`、`date`、`slug`、`draft`、`url`、`categories`、`tags`，第 1 章正文保留「作者：…」行供下一步提取作者。已存在的同名文件会被覆盖。

3. **重建书籍清单**（先检查，再写入）：

   ```bash
   python scripts/generate_books_json.py --dry-run  # 查看新增/移除/字段变化
   python scripts/generate_books_json.py            # 确认无误后写入 data/books.json
   ```

   若输出「警告: 未识别的分类」，说明该书的题材不在 `data/categories.json` 中，需先补齐分类定义（见下一步）再重跑。

4. **新增题材时**（仅在题材超出当前 6 类时需要）：在 `data/categories.json` 增加 `{zh, en, intro}`；在 `pages/categories/` 下新建 `<en>.md`，参照现有文件填写 `title`、`url: "/category/<en>/"`、`type: "category"`、`cat_en: "<en>"`、`draft: false`；并在 `blog_Tag` 中登记对应题材编号。

5. **清理旧文件**：`zblog2book.py` 只覆盖/新增文件，不会删除 `content/` 中已下架或改名的书籍目录，也不会删除 `data/books.json` 之外的残留页面，需手动清理。

6. **重新构建并检查**：

   ```bash
   hugo server
   hugo --gc --minify --cleanDestinationDir
   ```

   打开首页、分类页、书籍目录和阅读页抽查书籍数量、章节链接与上下章跳转。

### 手工添加单本书（不走 MDB）

1. 在 `content/` 下新建英文小写 `slug` 目录，按 `1.md`、`2.md`… 连续编号，每章按上面的 front matter 格式编写，第 1 章放「作者：」行与简介。
2. 运行 `python scripts/generate_books_json.py` 自动把新书登记进 `data/books.json`（封面色会自动分配；想自定义渐变色可随后修改该书的 `cover_from` / `cover_to`，下次重跑会保留）。
3. 执行 `hugo --gc --minify --cleanDestinationDir`。
