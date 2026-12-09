#!/usr/bin/env python3
"""Build data.js for the 3D cosmic-web viewer.

Sources
-------
* Supercluster positions / distances / sizes: "A List of the Nearest
  Superclusters", Atlas of the Universe / Durham University lecture notes,
  based on Abell-ACO cluster compilations (Struble & Rood 1999; Fairall 1998).
* Real galaxy overlay: first rows of the public NANOGrav 2MRS galaxy catalog
  (Huchra et al. 2012, ApJS 199, 26), fetched from
  github.com/nanograv/nanograv_galaxy_catalog_2MRS.
* Voids and a few structure labels: published values (Tully et al. 2014;
  literature values for Bootes / Local Void etc.).

The point cloud in the app is a schematic reconstruction guided by the
supercluster catalogue; only the `real2mrs` layer is measured galaxy data.
"""
import json
import math
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
MLY_PER_MPC = 3.26156

# name_zh, name_en, RA hours, Dec deg, distance Mly, size Mly, label rank, blurb
SC = [
    ("室女座超星系团", "Virgo Supercluster", 12.4, 12, 54, 100, 1,
     "我们所在的结构，直径约 1 亿光年；室女座星系团位于其中心，距我们约 5,400 万光年。"),
    ("拉尼亚凯亚超星系团", "Laniakea Supercluster", 13.3, -35, 200, 300, 1,
     "2014 年由 Tully 等人定义，包含约 10 万个星系、跨度约 5 亿光年；银河系位于其边缘。"),
    ("半人马座超星系团", "Centaurus Supercluster", 13.0, -32, 194, 150, 0,
     "拉尼亚凯亚的核心区域之一，包含著名的半人马座 A 星系团。"),
    ("英仙-双鱼座超星系团", "Perseus-Pisces Supercluster", 2.5, 40, 222, 100, 1,
     "北天一条显著的纤维状结构，包含英仙座星系团，距我们约 2.2 亿光年。"),
    ("孔雀-印第安座超星系团", "Pavo-Indus Supercluster", 20.6, -37, 235, 100, 1,
     "南天的大型超星系团，包含孔雀座与印第安座方向的富星系团。"),
    ("后发座超星系团", "Coma Supercluster", 12.4, 24, 290, 100, 1,
     "后发座星系团所在地，距我们约 2.9 亿光年；是 1930 年代最早被确认的星系团之一。"),
    ("凤凰-玉夫座超星系团", "Phoenix-Sculptor Supercluster", 0.9, -48, 372, 150, 0,
     "南天凤凰座与玉夫座方向的超星系团。"),
    ("武仙座超星系团", "Hercules Supercluster", 16.4, 37, 413, 100, 1,
     "北天武仙座方向的富超星系团，包含多个 Abell 星系团。"),
    ("狮子座超星系团", "Leo Supercluster", 11.1, 23, 440, 150, 0,
     "狮子座方向的大型结构，与后发座超星系团相邻。"),
    ("夏普力超星系团", "Shapley Supercluster", 13.9, -32, 507, 100, 0,
     "局部宇宙中最致密的巨型结构之一，其引力显著影响本星系群的运动。"),
    ("武仙座超星系团（b）", "Hercules Supercluster (b)", 15.8, 16, 507, 150, 0,
     "武仙座方向的另一片富星系团集合。"),
    ("天鸽-天兔座超星系团", "Columba-Lepus Supercluster", 6.0, -27, 521, 200, 0,
     "南天天鸽座与天兔座方向的大型超星系团。"),
    ("飞马座超星系团", "Pegasus Supercluster", 23.5, 15, 548, 100, 0,
     "飞马座方向的超星系团。"),
    ("鲸鱼座超星系团", "Cetus Supercluster", 1.1, 0, 588, 100, 0,
     "鲸鱼座方向的结构，靠近双鱼-鲸鱼座复合体。"),
    ("双鱼座超星系团", "Pisces Supercluster", 1.4, 15, 601, 150, 0,
     "双鱼座方向的结构。"),
    ("夏普力超星系团（b）", "Shapley Supercluster (b)", 13.4, -30, 654, 200, 1,
     "夏普力复合体的外围部分，跨度可达 2 亿光年，距我们约 6.5 亿光年。"),
    ("玉夫座超星系团", "Sculptor Supercluster", 23.7, -36, 668, 100, 0,
     "玉夫座方向的超星系团。"),
    ("六分仪座超星系团", "Sextans Supercluster", 10.3, -5, 681, 200, 0,
     "六分仪座方向的大型结构。"),
    ("船尾-船底座超星系团", "Puppis-Carina Supercluster", 6.3, -53, 694, 100, 0,
     "南天船尾座与船底座方向的超星系团。"),
    ("狮子-室女座超星系团", "Leo-Virgo Supercluster", 11.5, -4, 708, 100, 0,
     "狮子座与室女座之间的结构。"),
    ("室女-巨蛇座超星系团", "Virgo-Serpens Supercluster", 15.2, 6, 708, 150, 0,
     "室女座与巨蛇座方向的结构。"),
    ("宝瓶座超星系团", "Aquarius Supercluster", 21.9, -7, 747, 100, 0,
     "宝瓶座方向的超星系团。"),
    ("鲸鱼座超星系团（b）", "Cetus Supercluster (b)", 2.3, -8, 774, 150, 0,
     "鲸鱼座方向的另一片结构。"),
    ("大熊座超星系团", "Ursa Major Supercluster", 11.8, 56, 787, 200, 1,
     "北天大熊座方向的大型超星系团，跨度约 2 亿光年。"),
    ("天龙-小熊座超星系团", "Draco-Ursa Minor Supercluster", 17.6, 78, 787, 150, 0,
     "北天极附近的结构。"),
    ("望远镜座超星系团", "Telescopium Supercluster", 20.2, -56, 787, 100, 0,
     "南天望远镜座方向的超星系团。"),
    ("摩羯座超星系团", "Capricornus Supercluster", 21.8, -18, 787, 100, 0,
     "摩羯座方向的超星系团。"),
    ("双鱼-鲸鱼座复合体（a）", "Pisces-Cetus Complex (a)", 0.6, -21, 813, 350, 1,
     "包含拉尼亚凯亚在内的巨大复合体，延伸约 10 亿光年，是局部宇宙最大的结构之一。"),
    ("天龙-武仙座超星系团", "Draco-Hercules Supercluster", 16.2, 52, 813, 150, 0,
     "天龙座与武仙座方向的结构。"),
    ("牧夫座超星系团", "Bootes Supercluster", 13.9, 24, 826, 150, 1,
     "牧夫座方向的超星系团，紧邻著名的牧夫座空洞。"),
    ("凤凰座超星系团", "Phoenix Supercluster", 1.1, -49, 852, 100, 0,
     "凤凰座方向的超星系团。"),
    ("双鱼-鲸鱼座复合体（b）", "Pisces-Cetus Complex (b)", 1.5, 17, 852, 200, 0,
     "双鱼-鲸鱼座复合体的另一部分。"),
    ("波江-天炉座超星系团", "Eridanus-Fornax Supercluster", 3.2, -24, 879, 150, 0,
     "波江座与天炉座方向的结构。"),
    ("鲸鱼座超星系团（c）", "Cetus Supercluster (c)", 0.9, 0, 892, 100, 0,
     "鲸鱼座方向的远处结构。"),
    ("时钟座超星系团", "Horologium Supercluster", 3.5, -48, 905, 550, 1,
     "已知最大的超星系团之一，跨度约 5.5 亿光年，距我们约 9 亿光年。"),
    ("波江-天兔座超星系团", "Eridanus-Lepus Supercluster", 4.7, -21, 905, 200, 0,
     "南天波江座与天兔座方向的结构。"),
    ("飞马座超星系团（b）", "Pegasus Supercluster (b)", 23.6, 20, 918, 100, 0,
     "飞马座方向的远处结构。"),
    ("杜鹃座超星系团", "Tucana Supercluster", 1.0, -66, 931, 150, 0,
     "南天杜鹃座方向的结构。"),
    ("狮子座超星系团（b）", "Leo Supercluster (b)", 11.2, 4, 970, 150, 0,
     "狮子座方向的远处结构。"),
    ("北冕座超星系团", "Corona Borealis Supercluster", 15.4, 30, 970, 250, 1,
     "北冕座方向的大尺度结构，距我们约 9.7 亿光年。"),
    ("宝瓶座超星系团（b）", "Aquarius Supercluster (b)", 22.7, -17, 970, 100, 0,
     "宝瓶座方向的远处结构。"),
    ("六分仪座超星系团（b）", "Sextans Supercluster (b)", 10.6, 4, 983, 100, 0,
     "六分仪座方向的远处结构。"),
    ("大熊座超星系团（b）", "Ursa Major Supercluster (b)", 11.2, 41, 996, 50, 0,
     "大熊座方向的小型结构。"),
    ("大熊-后发座超星系团", "Ursa Major-Coma Supercluster", 12.0, 32, 996, 100, 0,
     "大熊座与后发座之间的结构。"),
    ("牧夫座超星系团（b）", "Bootes Supercluster (b)", 14.0, 27, 996, 150, 0,
     "牧夫座方向的远处结构。"),
    ("印第安座超星系团", "Indus Supercluster", 21.9, -55, 1008, 200, 1,
     "南天印第安座方向的大型超星系团，位于 10 亿光年视野边缘。"),
]

# extra labels not tied to a generated cluster node
SPECIAL_LABELS = [
    ("银河系", "Milky Way", 0.0, 0.0, 0.0, "center",
     "我们的家园星系，一个直径约 10 万光年的棒旋星系。本图以它为中心。"),
    ("斯隆长城", "Sloan Great Wall", 13.0, 30, 1000, "wall",
     "2003 年发现的巨型星系壁，长约 13.8 亿光年，主体位于本图边缘之外。"),
    ("CfA2 大长城", "CfA2 Great Wall", 12.0, 45, 480, "wall",
     "1989 年发现的“大长城”，延伸约 5 亿光年，是第一个被识别出的巨型星系壁。"),
    ("牧夫座空洞", "Bootes Void", 14.8, 28, 700, "void",
     "直径约 3.3 亿光年的巨大低密度区，内部星系极为稀少。"),
    ("地方空洞", "Local Void", 18.7, 22, 120, "void",
     "银河系附近的一处低密度区域，与本星系群的运动有关。"),
    ("银河系盘面 · 隐匿带", "Zone of Avoidance", 0.0, 0.0, 760, "zone",
     "银河系尘埃沿银道面遮蔽远方星系，形成天文学中的“隐匿带”。"),
]

VOIDS = [
    ("牧夫座空洞", "Bootes Void", 14.8, 28, 700, 150,
     "直径约 3.3 亿光年的巨大低密度区，内部星系极为稀少。"),
    ("地方空洞", "Local Void", 18.7, 22, 120, 80,
     "银河系附近的一处低密度区域，与本星系群的运动有关。"),
    ("玉夫座空洞", "Sculptor Void", 0.5, -32, 350, 100,
     "南天玉夫座方向的巨大空洞。"),
    ("摩羯座空洞", "Capricornus Void", 21.0, -20, 600, 90,
     "摩羯座方向的低密度区域。"),
]

# major walls through triplets of superclusters (indices into SC)
WALLS = [
    ("CfA2 大长城", [5, 8, 7], 14, 8000),        # Coma, Leo, Hercules a
    ("斯隆长城", [29, 39, 23], 16, 7000),         # Bootes, Corona Borealis, Ursa Major
    ("双鱼-鲸鱼座壁", [14, 13, 27], 14, 7000),    # Pisces, Cetus, Pisces-Cetus a
    ("时钟座壁", [34, 35, 30], 15, 6000),         # Horologium, Eridanus-Lepus, Phoenix
]

HEADER_RE = re.compile(r"^(\d{8})([+-]\d{7})\s+([\d.]+)\s+([\d.]+)\s+([\d.eE+-]+)\s+(\d+)\s+(\d+)\s*$")


def radec_to_xyz(ra_h, dec_deg, d):
    ra = math.radians(ra_h * 15.0)
    dec = math.radians(dec_deg)
    return (
        d * math.cos(dec) * math.cos(ra),
        d * math.cos(dec) * math.sin(ra),
        d * math.sin(dec),
    )


def galactic_to_xyz(l_deg, b_deg, d):
    """Convert Galactic l,b to the equatorial Cartesian frame used by the app."""
    # equatorial unit vectors of the Galactic pole and Galactic centre (J2000)
    gp = radec_to_xyz(192.85948 / 15.0, 27.12825, 1.0)
    gc = radec_to_xyz(266.40500 / 15.0, -28.93617, 1.0)
    # orthogonalise gc against gp
    dot = sum(a * b for a, b in zip(gc, gp))
    gc = tuple(a - dot * b for a, b in zip(gc, gp))
    norm = math.sqrt(sum(a * a for a in gc))
    gc = tuple(a / norm for a in gc)
    side = (
        gp[1] * gc[2] - gp[2] * gc[1],
        gp[2] * gc[0] - gp[0] * gc[2],
        gp[0] * gc[1] - gp[1] * gc[0],
    )
    l = math.radians(l_deg)
    b = math.radians(b_deg)
    return tuple(d * (math.cos(b) * (math.cos(l) * gc[i] + math.sin(l) * side[i]) + math.sin(b) * gp[i])
                 for i in range(3))


def parse_real():
    path = HERE / "2mrs_sample.txt"
    out = []
    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        m = HEADER_RE.match(line.strip())
        if not m:
            continue
        name = m.group(1) + m.group(2)
        dist = float(m.group(3))
        if dist <= 0.5 or dist >= 306.0:
            continue
        ra_h = (int(name[0:2]) + int(name[2:4]) / 60.0
                + (int(name[4:6]) + int(name[6:8]) / 100.0) / 3600.0)
        sign = 1 if name[8] == "+" else -1
        dec = sign * (int(name[9:11]) + int(name[11:13]) / 60.0
                      + (int(name[13:15]) + int(name[15:16]) / 10.0) / 3600.0)
        d = dist * MLY_PER_MPC
        x, y, z = radec_to_xyz(ra_h, dec, d)
        out.append([round(x, 1), round(y, 1), round(z, 1), round(d, 1)])
    return out


def main():
    sc = []
    for i, (zh, en, ra, dec, d, size, rank, blurb) in enumerate(SC):
        x, y, z = radec_to_xyz(ra, dec, d)
        sc.append({
            "id": i, "zh": zh, "en": en, "ra": ra, "dec": dec,
            "d": d, "size": size, "rank": rank, "blurb": blurb,
            "x": round(x, 1), "y": round(y, 1), "z": round(z, 1),
        })

    labels = []
    for zh, en, ra, dec, d, kind, blurb in SPECIAL_LABELS:
        if kind == "center":
            x = y = z = 0.0
        elif kind == "zone":
            x, y, z = galactic_to_xyz(140.0, 0.0, d)
        else:
            x, y, z = radec_to_xyz(ra, dec, d)
        labels.append({"zh": zh, "en": en, "x": round(x, 1), "y": round(y, 1),
                       "z": round(z, 1), "d": d, "kind": kind, "blurb": blurb})

    voids = []
    for zh, en, ra, dec, d, r, blurb in VOIDS:
        x, y, z = radec_to_xyz(ra, dec, d)
        voids.append({"zh": zh, "en": en, "x": round(x, 1), "y": round(y, 1),
                      "z": round(z, 1), "r": r, "blurb": blurb})

    walls = []
    for name, idx, thick, count in WALLS:
        walls.append({"name": name, "nodes": idx, "thickness": thick, "count": count})

    real = parse_real()
    data = {"superclusters": sc, "labels": labels, "voids": voids,
            "walls": walls, "real2mrs": real}
    text = "window.COSMIC_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (HERE / "data.js").write_text(text, encoding="utf-8")
    print(f"superclusters: {len(sc)}  labels: {len(labels)}  voids: {len(voids)}  real2mrs: {len(real)}")
    print(f"data.js bytes: {len(text.encode('utf-8'))}")


if __name__ == "__main__":
    main()
