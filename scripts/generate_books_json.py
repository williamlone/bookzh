#!/usr/bin/env python3
"""根据 content/ 目录的章节 Markdown 生成 data/books.json。

用法（在项目根目录执行）：
    python scripts/generate_books_json.py            # 生成并写入 data/books.json
    python scripts/generate_books_json.py --dry-run  # 只检查并打印变更摘要，不写文件

数据来源：
- 书名、分类：「内容简介」页（0.md）front matter 的 tags[0]、categories[0]
- 作者、简介：「内容简介」页（0.md）正文开头的「作者：xxx」行及其后的简介段落
- 章节数、字数、首末章链接：除「内容简介」页（0.md）外所有章节文件的数量、去空白后字符总数与 slug，章节从 1.md 开始统计
- 分类英文 key：data/categories.json 中 zh -> en 的映射
- 封面渐变色：内容中不存在，已有书籍沿用旧 books.json 的值，新书按 slug 从色板中稳定选取
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT_DIR = ROOT / "content"
CATEGORIES_FILE = ROOT / "data" / "categories.json"
BOOKS_FILE = ROOT / "data" / "books.json"

FRONT_MATTER_RE = re.compile(r"\A---\s*\r?\n(.*?)\r?\n---\s*\r?\n(.*)\Z", re.S)
AUTHOR_RE = re.compile(r"^作者[：:]\s*(.+)$")
LIST_FIELD_TEMPLATE = r'(?m)^{key}:\s*\n((?:\s*-\s*"[^"]*"\s*\r?\n?)+)'

# 新书默认的封面渐变配色（与现有站点使用的色板一致）
COVER_PALETTE = [
    ("#9a5b2c", "#dfa46a"),
    ("#5b4b6b", "#b39bc8"),
    ("#3d5a80", "#8aaed1"),
    ("#2f6f5e", "#7db9a0"),
    ("#8c3b3b", "#d98b73"),
    ("#5c6b73", "#9bb0b8"),
]


def parse_chapter(path: Path) -> tuple[dict[str, object], str]:
    """解析章节 Markdown 的 front matter 与正文。"""
    text = path.read_text(encoding="utf-8")
    match = FRONT_MATTER_RE.match(text)
    if not match:
        raise ValueError(f"缺少 front matter: {path}")
    front, body = match.group(1), match.group(2)
    data: dict[str, object] = {"draft": False}
    for key in ("title", "slug", "url"):
        m = re.search(rf'(?m)^{key}:\s*"?([^"\r\n]+)"?\s*$', front)
        if m:
            data[key] = m.group(1).strip()
    if re.search(r"(?m)^draft:\s*true\s*$", front):
        data["draft"] = True
    for key in ("categories", "tags"):
        m = re.search(LIST_FIELD_TEMPLATE.format(key=key), front)
        data[key] = re.findall(r'"([^"]*)"', m.group(1)) if m else []
    return data, body


def pick_cover(slug: str) -> tuple[str, str]:
    digest = hashlib.sha256(slug.encode("utf-8")).hexdigest()
    return COVER_PALETTE[int(digest[:8], 16) % len(COVER_PALETTE)]


def build_books(existing: dict[str, dict]) -> tuple[list[dict], list[str]]:
    categories = json.loads(CATEGORIES_FILE.read_text(encoding="utf-8"))
    zh_to_en = {c["zh"]: c["en"] for c in categories}
    books: list[dict] = []
    warnings: list[str] = []

    for book_dir in sorted(p for p in CONTENT_DIR.iterdir() if p.is_dir()):
        # 「内容简介」页：slug 为 "0"，用于提取书名/分类/作者/简介，不参与章节统计
        intro_chapter = None
        chapters = []
        for path in sorted(book_dir.glob("*.md")):
            meta, body = parse_chapter(path)
            if meta["draft"]:
                continue
            if str(meta.get("slug", "")) == "0":
                intro_chapter = (meta, body)
            else:
                chapters.append((path, meta, body))
        if not chapters:
            warnings.append(f"跳过空目录（无有效章节）: {book_dir.name}")
            continue

        def chapter_no(item: tuple[Path, dict[str, object], str]) -> int:
            slug = str(item[1].get("slug", ""))
            return int(slug) if slug.isdigit() else 10**9

        # 书名、分类、作者、简介均来自「内容简介」页；缺失时回退到第一章
        if intro_chapter is not None:
            first_meta, first_body = intro_chapter
        else:
            warnings.append(f"缺少「内容简介」页（0.md），使用第一章信息: {book_dir.name}")
            _, first_meta, first_body = min(chapters, key=chapter_no)
        lines = [line.strip() for line in first_body.strip().splitlines() if line.strip()]
        author = ""
        if lines and (m := AUTHOR_RE.match(lines[0])):
            author = m.group(1).strip()
            lines = lines[1:]
        intro = "\n\n".join(lines).strip()

        tags = first_meta["tags"] or []
        categories_zh = first_meta["categories"] or []
        name = tags[0] if tags else str(first_meta.get("title", book_dir.name)).split(" ", 1)[0]
        category = categories_zh[0] if categories_zh else ""
        category_en = zh_to_en.get(category, "")
        if not category_en:
            warnings.append(f"未识别的分类「{category}」，请同步更新 data/categories.json: {book_dir.name}")

        numbers = [int(str(meta["slug"])) for _, meta, _ in chapters if str(meta.get("slug", "")).isdigit()]
        if len(numbers) != len(chapters):
            warnings.append(f"存在无法解析 slug 的章节: {book_dir.name}")
        first_no = min(numbers) if numbers else 1
        last_no = max(numbers) if numbers else len(chapters)
        words = sum(len(re.sub(r"\s+", "", body)) for _, _, body in chapters)

        old = existing.get(book_dir.name, {})
        cover_from, cover_to = old.get("cover_from"), old.get("cover_to")
        if not cover_from or not cover_to:
            cover_from, cover_to = pick_cover(book_dir.name)

        books.append(
            {
                "slug": book_dir.name,
                "name": name,
                "author": author,
                "category": category,
                "intro": intro,
                "chapters": len(chapters),
                "words": words,
                "first_chapter": f"/{book_dir.name}/{first_no}.htm",
                "last_chapter": f"/{book_dir.name}/{last_no}.htm",
                "cover_from": cover_from,
                "cover_to": cover_to,
                "category_en": category_en,
            }
        )
    books.sort(key=lambda b: (-b["chapters"], b["slug"]))
    return books, warnings


def main() -> int:
    parser = argparse.ArgumentParser(description="根据 content/ 生成 data/books.json")
    parser.add_argument("--dry-run", action="store_true", help="仅检查并输出摘要，不写入文件")
    args = parser.parse_args()

    existing_list = json.loads(BOOKS_FILE.read_text(encoding="utf-8")) if BOOKS_FILE.exists() else []
    existing = {b["slug"]: b for b in existing_list}
    books, warnings = build_books(existing)

    for msg in warnings:
        print(f"警告: {msg}", file=sys.stderr)

    old_text = BOOKS_FILE.read_bytes().decode("utf-8") if BOOKS_FILE.exists() else ""
    new_text = json.dumps(books, ensure_ascii=False, indent=1).replace("\n", "\r\n")

    added = sorted({b["slug"] for b in books} - set(existing))
    removed = sorted(set(existing) - {b["slug"] for b in books})
    changed = sorted(b["slug"] for b in books if b["slug"] in existing and b != existing[b["slug"]])
    print(f"共 {len(books)} 部作品：新增 {len(added)}，移除 {len(removed)}，字段变化 {len(changed)}")
    if added:
        print("新增: " + ", ".join(added))
    if removed:
        print("移除: " + ", ".join(removed))
    if changed:
        print("变化: " + ", ".join(changed))

    if args.dry_run:
        print("（--dry-run，未写入文件）")
        return 0
    if new_text == old_text:
        print("data/books.json 已是最新，无需写入")
        return 0

    BOOKS_FILE.write_bytes(new_text.encode("utf-8"))
    print(f"已写入 {BOOKS_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
