"""生成 4 张 README 用的示意图。

不依赖外网截图，纯粹用 PIL 画技术示意。运行：
    python scripts/gen_doc_images.py
输出：docs/images/*.png
"""
from __future__ import annotations

import math
import os
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "images"
OUT.mkdir(parents=True, exist_ok=True)

# 尝试找支持中文的字体（Windows 自带）
def _find_font(size: int) -> ImageFont.FreeTypeFont:
    for cand in [
        "C:/Windows/Fonts/msyh.ttc",       # 微软雅黑
        "C:/Windows/Fonts/msyh.ttf",
        "C:/Windows/Fonts/simhei.ttf",     # 黑体
        "C:/Windows/Fonts/simsun.ttc",     # 宋体
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]:
        if os.path.exists(cand):
            try:
                return ImageFont.truetype(cand, size)
            except Exception:
                continue
    return ImageFont.load_default()


F_TITLE = _find_font(36)
F_BODY = _find_font(22)
F_SMALL = _find_font(18)
F_TINY = _find_font(14)


# ---------- 调色板 ----------
WARM_BG = (252, 244, 230)
WARM_BORDER = (110, 68, 41)
WARM_TEXT = (58, 36, 26)
ACCENT = (168, 113, 66)
GREEN_GRASS = (111, 165, 106)
GREEN_DEEP = (61, 109, 61)
BLUE_WATER = (78, 161, 196)
SAND = (212, 169, 120)
ROAD = (156, 136, 102)
DARK = (40, 26, 16)


def _new(w: int, h: int, bg=WARM_BG) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (w, h), bg)
    return img, ImageDraw.Draw(img)


def _rounded_box(d: ImageDraw.ImageDraw, box, fill, border=None, radius=10):
    x0, y0, x1, y1 = box
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=border, width=2)


def _text_centered(d, text, xy, font, fill=WARM_TEXT):
    x, y = xy
    bbox = d.textbbox((0, 0), text, font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    d.text((x - w / 2 - bbox[0], y - h / 2 - bbox[1]), text, font=font, fill=fill)


def _arrow(d, p0, p1, color=WARM_BORDER, width=3):
    d.line([p0, p1], fill=color, width=width)
    # 箭头
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    L = math.hypot(dx, dy) or 1
    ux, uy = dx / L, dy / L
    # 两个侧翼
    size = 12
    wing1 = (p1[0] - ux * size - uy * size * 0.6, p1[1] - uy * size + ux * size * 0.6)
    wing2 = (p1[0] - ux * size + uy * size * 0.6, p1[1] - uy * size - ux * size * 0.6)
    d.polygon([p1, wing1, wing2], fill=color)


# ============== 1. 架构图 ==============
def arch():
    W, H = 1200, 600
    img, d = _new(W, H)

    # 标题
    _text_centered(d, "整体架构", (W / 2, 50), F_TITLE)

    # 浏览器/前端 框
    _rounded_box(d, (40, 120, 700, 540), fill=(244, 231, 212), border=WARM_BORDER, radius=14)
    _text_centered(d, "浏览器：React + Pixi.js 8", (370, 150), F_BODY)
    # 内部分两个子框
    _rounded_box(d, (60, 190, 360, 510), fill=(255, 248, 235), border=ACCENT, radius=10)
    _text_centered(d, "UI 层", (210, 220), F_BODY)
    _text_centered(d, "TopBar / PlayerDetails", (210, 270), F_SMALL)
    _text_centered(d, "EventStream", (210, 310), F_SMALL)
    _text_centered(d, "usePolling 1.5s", (210, 360), F_SMALL)
    _text_centered(d, "→ /api/state", (210, 400), F_SMALL)
    _text_centered(d, "→ /api/events", (210, 440), F_SMALL)

    _rounded_box(d, (380, 190, 680, 510), fill=(255, 248, 235), border=ACCENT, radius=10)
    _text_centered(d, "Pixi 渲染层", (530, 220), F_BODY)
    _text_centered(d, "StaticMap：blit 64×48 tile", (530, 270), F_SMALL)
    _text_centered(d, "49 个 animatedSprites", (530, 310), F_SMALL)
    _text_centered(d, "16 NPC 路径插值", (530, 360), F_SMALL)
    _text_centered(d, "viewport 拖拽/缩放", (530, 400), F_SMALL)
    _text_centered(d, "PIXI 8 + pixi-viewport 6", (530, 440), F_SMALL)

    # 后端 框
    _rounded_box(d, (740, 120, 1160, 540), fill=(244, 231, 212), border=WARM_BORDER, radius=14)
    _text_centered(d, "后端：Python + FastAPI", (950, 150), F_BODY)
    _rounded_box(d, (760, 190, 1140, 320), fill=(255, 248, 235), border=ACCENT, radius=10)
    _text_centered(d, "town.tick() 每 8s", (950, 220), F_BODY)
    _text_centered(d, "16 × Agent.decide()", (950, 260), F_SMALL)
    _text_centered(d, "A* 寻路 (grid.py)", (950, 295), F_SMALL)

    _rounded_box(d, (760, 340, 1140, 510), fill=(255, 248, 235), border=ACCENT, radius=10)
    _text_centered(d, "LLM Provider", (950, 370), F_BODY)
    _text_centered(d, "|  ", (950, 410), F_SMALL)
    _text_centered(d, "(OpenAI 兼容接口)", (950, 445), F_SMALL)

    # 连线：API 请求 / 响应
    _arrow(d, (680, 420), (760, 420), color=ACCENT, width=4)
    _arrow(d, (760, 460), (680, 460), color=ACCENT, width=4)
    _text_centered(d, "GET /api/state", (720, 400), F_TINY, fill=ACCENT)
    _text_centered(d, "GET /api/events", (720, 485), F_TINY, fill=ACCENT)

    img.save(OUT / "architecture.png", optimize=True)
    print("[OK] architecture.png")


# ============== 2. 地图对照图 ==============
def map_compare():
    W, H = 1200, 520
    img, d = _new(W, H)
    _text_centered(d, "地图对照：旧自绘 SVG vs ai-town 美术", (W / 2, 40), F_TITLE)

    # 左：旧自绘（简陋）
    LBOX = (40, 90, 580, 470)
    _rounded_box(d, LBOX, fill=(255, 248, 235), border=WARM_BORDER, radius=12)
    _text_centered(d, "旧版本：自绘 SVG", (310, 115), F_BODY)
    # 旧版底色 + 简陋方块当"建筑"
    d.rectangle((60, 150, 560, 450), fill=GREEN_GRASS)
    for x, y, w, h, color in [
        (90, 180, 90, 70, SAND),
        (220, 180, 80, 70, SAND),
        (340, 180, 90, 70, SAND),
        (90, 290, 90, 70, SAND),
        (220, 290, 80, 70, SAND),
        (340, 290, 90, 70, SAND),
        (450, 200, 90, 90, (200, 150, 100)),
    ]:
        d.rectangle((x, y, x + w, y + h), fill=color, outline=DARK, width=2)
    # 道路
    d.rectangle((60, 270, 560, 290), fill=ROAD)
    d.rectangle((300, 150, 320, 450), fill=ROAD)
    # 简陋 emoji 标签
    for x, y, label in [
        (135, 215, "☕"),
        (260, 215, "🏛"),
        (385, 215, "📚"),
        (135, 325, "🌳"),
        (495, 245, "🏠"),
    ]:
        _text_centered(d, label, (x, y), F_BODY)

    # 右：新 ai-town
    RBOX = (620, 90, 1160, 470)
    _rounded_box(d, RBOX, fill=(255, 248, 235), border=WARM_BORDER, radius=12)
    _text_centered(d, "新版本：ai-town gentle-obj.png", (890, 115), F_BODY)
    # 草地
    d.rectangle((640, 150, 1140, 450), fill=GREEN_GRASS)
    # 草地斑点
    for _ in range(180):
        x = 640 + random.random() * 500
        y = 150 + random.random() * 300
        r = 1.5 + random.random() * 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=GREEN_DEEP)
    # 池塘
    d.ellipse((1040, 380, 1100, 410), fill=BLUE_WATER)
    # 树
    for x, y in [(680, 200), (720, 400), (1080, 180), (700, 320)]:
        d.ellipse((x - 18, y - 22, x + 18, y + 14), fill=(60, 90, 60), outline=DARK)
        d.ellipse((x, y - 18, x + 12, y - 4), fill=(80, 120, 80))
    # 房屋方块（模拟 ai-town 各种建筑 sprite）
    for x, y, w, h, color in [
        (770, 180, 80, 60, (200, 170, 130)),
        (870, 200, 70, 60, (180, 150, 110)),
        (950, 180, 80, 70, (210, 180, 140)),
        (770, 280, 80, 60, (200, 170, 130)),
        (870, 300, 80, 70, (190, 160, 120)),
        (950, 280, 80, 60, (210, 180, 140)),
    ]:
        d.rectangle((x, y, x + w, y + h), fill=color, outline=WARM_BORDER, width=2)
        # 屋顶阴影
        d.rectangle((x, y, x + w, y + 8), fill=(140, 90, 60))
    # 道路
    d.rectangle((640, 280, 1140, 296), fill=ROAD)
    d.rectangle((880, 150, 894, 450), fill=ROAD)
    # 营火 + 烟雾
    fx, fy = 820, 360
    d.ellipse((fx - 8, fy - 4, fx + 8, fy + 4), fill=(230, 140, 60))  # 火
    d.ellipse((fx - 5, fy - 8, fx + 5, fy - 2), fill=(255, 200, 80))
    d.ellipse((fx - 4, fy - 18, fx + 4, fy - 10), fill=(180, 180, 180))  # 烟
    # 标签
    for x, y, label in [
        (810, 215, "☕"),
        (905, 235, "📚"),
        (990, 215, "🏛"),
        (810, 315, "🌳"),
        (990, 315, "🏃"),
        (905, 415, "🏠"),
    ]:
        _text_centered(d, label, (x, y), F_BODY)

    img.save(OUT / "map-compare.png", optimize=True)
    print("[OK] map-compare.png")


# ============== 3. A* 寻路 ==============
def astar_demo():
    W, H = 800, 600
    img, d = _new(W, H)
    _text_centered(d, "A* 寻路：64×48 栅格", (W / 2, 40), F_TITLE)

    cols, rows = 32, 24  # 缩放显示
    ox, oy = 80, 90
    cell = 22

    # 底色草地
    d.rectangle((ox, oy, ox + cols * cell, oy + rows * cell), fill=GREEN_GRASS)
    # 网格
    for c in range(cols + 1):
        x = ox + c * cell
        d.line([(x, oy), (x, oy + rows * cell)], fill=(200, 200, 200), width=1)
    for r in range(rows + 1):
        y = oy + r * cell
        d.line([(ox, y), (ox + cols * cell, y)], fill=(200, 200, 200), width=1)

    # 画几块"建筑"（墙）
    walls = [
        (4, 3, 8, 7),   # cafe
        (16, 1, 21, 5), # library
        (20, 9, 25, 13),# gym
        (2, 13, 8, 18), # park
        (16, 18, 21, 22),# home
        (12, 11, 14, 13),# 中央装饰
    ]
    for x0, y0, x1, y1 in walls:
        d.rectangle(
            (ox + x0 * cell, oy + y0 * cell, ox + (x1 + 1) * cell, oy + (y1 + 1) * cell),
            fill=SAND, outline=DARK, width=2,
        )

    # 模拟 A* 路径（cafe -> library）
    # 手画一条蜿蜒路径
    path_pts = [
        (3, 5), (3, 8), (6, 8), (6, 10), (10, 10), (10, 12), (12, 12), (12, 10),
        (15, 10), (15, 6), (15, 4), (16, 4), (18, 4), (20, 4), (22, 4),
    ]
    # 起点/终点圆
    sx, sy = ox + path_pts[0][0] * cell + cell / 2, oy + path_pts[0][1] * cell + cell / 2
    ex, ey = ox + path_pts[-1][0] * cell + cell / 2, oy + path_pts[-1][1] * cell + cell / 2
    d.ellipse((sx - 10, sy - 10, sx + 10, sy + 10), fill=(200, 80, 80))
    d.ellipse((ex - 10, ey - 10, ex + 10, ey + 10), fill=(80, 200, 80))

    # 路径线
    for i in range(len(path_pts) - 1):
        x0, y0 = path_pts[i]
        x1, y1 = path_pts[i + 1]
        px0 = ox + x0 * cell + cell / 2
        py0 = oy + y0 * cell + cell / 2
        px1 = ox + x1 * cell + cell / 2
        py1 = oy + y1 * cell + cell / 2
        d.line([(px0, py0), (px1, py1)], fill=(40, 120, 220), width=4)

    # 图例
    d.ellipse((700, 510, 720, 530), fill=(200, 80, 80))
    d.text((725, 510), "起点 (cafe)", font=F_TINY, fill=WARM_TEXT)
    d.ellipse((700, 540, 720, 560), fill=(80, 200, 80))
    d.text((725, 540), "终点 (library)", font=F_TINY, fill=WARM_TEXT)
    d.rectangle((694, 570, 720, 580), fill=(40, 120, 220))
    d.text((725, 568), "A* 路径（绕开建筑）", font=F_TINY, fill=WARM_TEXT)

    img.save(OUT / "astar-path.png", optimize=True)
    print("[OK] astar-path.png")


# ============== 4. 渲染风格示意 ==============
def render_preview():
    """模拟 Pixi 渲染中的小镇：草地+路+建筑+几个 NPC+营火+风车。"""
    W, H = 1200, 700
    img, d = _new(W, H, bg=(20, 14, 8))
    # 整体加一个暖色滤镜
    overlay = Image.new("RGBA", (W, H), (60, 30, 10, 0))
    od = ImageDraw.Draw(overlay)

    # 标题
    _text_centered(d, "Pixi 渲染预览：ai-town 风格小镇", (W / 2, 50), F_TITLE, fill=(244, 231, 212))
    _text_centered(d, "（示意图，真实效果请跑 npm run dev 看浏览器）", (W / 2, 85), F_SMALL, fill=(180, 160, 130))

    # 地图区域
    mx, my, mw, mh = 100, 130, 1000, 540
    d.rectangle((mx, my, mx + mw, my + mh), fill=GREEN_GRASS)
    # 草地斑点
    for _ in range(400):
        x = mx + random.random() * mw
        y = my + random.random() * mh
        r = 1.5 + random.random() * 2.5
        d.ellipse((x - r, y - r, x + r, y + r), fill=(80, 130, 80))

    # 池塘
    d.ellipse((mx + 850, my + 380, mx + 940, my + 430), fill=BLUE_WATER)
    d.ellipse((mx + 870, my + 395, mx + 920, my + 420), fill=(100, 180, 220))

    # 十字主路
    d.rectangle((mx + 480, my, mx + 520, my + mh), fill=ROAD)
    d.rectangle((mx, my + 260, mx + mw, my + 300), fill=ROAD)
    # 路边线
    d.rectangle((mx + 480, my, mx + 520, my + mh), outline=(120, 100, 70), width=2)
    d.rectangle((mx, my + 260, mx + mw, my + 300), outline=(120, 100, 70), width=2)

    # 几栋房子（5 个地点）
    def house(x, y, w, h, roof_color, wall_color, label):
        d.rectangle((x, y, x + w, y + h), fill=wall_color, outline=WARM_BORDER, width=2)
        d.rectangle((x, y, x + w, y + 14), fill=roof_color)  # 屋顶
        d.rectangle((x + w / 2 - 8, y + h - 16, x + w / 2 + 8, y + h), fill=(80, 50, 30))  # 门
        # 标签
        _text_centered(d, label, (x + w / 2, y + h / 2 + 6), F_BODY)

    house(mx + 80, my + 80, 130, 90, (170, 110, 70), (215, 185, 145), "☕")
    house(mx + 720, my + 80, 130, 90, (170, 110, 70), (215, 185, 145), "📚")
    house(mx + 100, my + 420, 130, 90, (170, 110, 70), (215, 185, 145), "🌳")
    house(mx + 720, my + 380, 130, 90, (170, 110, 70), (215, 185, 145), "🏃")
    house(mx + 400, my + 460, 150, 90, (170, 110, 70), (215, 185, 145), "🏠")

    # 树
    def tree(x, y):
        d.ellipse((x - 18, y - 22, x + 18, y + 14), fill=(60, 90, 60), outline=DARK)
        d.ellipse((x - 12, y - 18, x + 8, y - 6), fill=(90, 130, 90))

    for x, y in [(mx + 280, my + 130), (mx + 280, my + 380), (mx + 600, my + 130),
                 (mx + 600, my + 380), (mx + 280, my + 250), (mx + 880, my + 250)]:
        tree(x, y)

    # 营火（带 3 圈 + 烟雾）
    fx, fy = mx + 350, my + 280
    d.ellipse((fx - 24, fy - 6, fx + 24, fy + 8), fill=(60, 40, 30))  # 石头围
    d.ellipse((fx - 10, fy - 4, fx + 10, fy + 4), fill=(230, 130, 50))  # 火
    d.ellipse((fx - 6, fy - 12, fx + 6, fy - 4), fill=(255, 200, 80))
    d.ellipse((fx - 4, fy - 24, fx + 4, fy - 14), fill=(180, 180, 180))  # 烟

    # 风车
    def windmill(x, y):
        d.rectangle((x - 4, y, x + 4, y + 80), fill=(120, 90, 60))  # 杆
        d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=DARK)  # 中心
        # 4 个叶片
        for ang in [0, 90, 180, 270]:
            rx, ry = math.cos(math.radians(ang)) * 28, math.sin(math.radians(ang)) * 28
            d.line([(x, y), (x + rx, y + ry)], fill=(220, 220, 220), width=3)

    windmill(mx + 920, my + 100)

    # 几个 NPC（程序化小人：圆头 + 矩形身体 + MBTI 字母）
    def npc(x, y, color, mbti):
        # 头
        d.ellipse((x - 9, y - 12, x + 9, y + 0), fill=(253, 248, 243), outline=DARK, width=1)
        d.ellipse((x - 2, y - 6, x - 1, y - 5), fill=DARK)
        d.ellipse((x + 1, y - 6, x + 2, y - 5), fill=DARK)
        # 身体
        d.rounded_rectangle((x - 8, y + 1, x + 8, y + 15), radius=3, fill=color, outline=DARK, width=1)
        # 标签
        bbox = d.textbbox((0, 0), mbti, font=F_TINY)
        tw = bbox[2] - bbox[0]
        d.text((x - tw / 2 - bbox[0], y + 4 - bbox[1]), mbti, font=F_TINY, fill=(253, 248, 243))

    # 把 MBTI 颜色简化成几种代表色
    MBTI_COLORS = {
        "INTJ": (148, 90, 200), "INTP": (180, 130, 220),
        "ENTJ": (200, 100, 80), "ENTP": (220, 140, 110),
        "INFJ": (148, 90, 200), "INFP": (180, 130, 220),
        "ENFJ": (200, 100, 80), "ENFP": (220, 140, 110),
        "ISTJ": (80, 130, 80), "ISFJ": (110, 160, 110),
        "ESTJ": (60, 100, 60), "ESFJ": (90, 130, 90),
        "ISTP": (80, 130, 80), "ISFP": (110, 160, 110),
        "ESTP": (60, 100, 60), "ESFP": (90, 130, 90),
    }
    for (px, py, mbti) in [
        (200, 200, "INTJ"), (350, 200, "INFP"), (500, 200, "ENFP"),
        (650, 200, "ISTP"), (800, 200, "ESTJ"),
        (200, 500, "ESFP"), (350, 500, "ISFJ"), (500, 500, "ENTP"),
        (650, 500, "INTP"), (800, 500, "ESFJ"),
    ]:
        npc(mx + px, my + py, MBTI_COLORS.get(mbti, (180, 180, 180)), mbti)

    # 1 个头顶气泡的 NPC
    bx, by = mx + 500, my + 200
    d.rounded_rectangle((bx - 50, by - 50, bx + 50, by - 22), radius=6, fill=(253, 248, 243), outline=(168, 113, 66), width=1)
    d.text((bx - 45, by - 45), "我觉得…", font=F_TINY, fill=DARK)
    # 三角
    d.polygon([(bx - 6, by - 22), (bx, by - 14), (bx + 6, by - 22)], fill=(253, 248, 243))

    img = img.convert("RGBA")
    img.alpha_composite(overlay)
    img = img.convert("RGB")
    img.save(OUT / "render-preview.png", optimize=True)
    print("[OK] render-preview.png")


if __name__ == "__main__":
    arch()
    map_compare()
    astar_demo()
    render_preview()
    print(f"\n所有图片已生成到 {OUT}/")
