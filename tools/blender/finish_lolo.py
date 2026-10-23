r"""洛洛（領角鴞）模型整理腳本（specs/002-lolo-character/plan.md 第 4 節）。

把 Tripo 轉出來的 AI 模型整理成遊戲用的 lolo.glb：
  1. 轉向、縮放：面向 +Z（glTF）、高度 1.0、原點在兩腳中間的地面
  2. 減面：身體 ≤ 3,800 個三角面
  3. 顏色：讀貼圖顏色，換成色票裡的顏色，寫成頂點色，刪掉貼圖
  4. 去掉 AI 畫的眼睛（塗成臉盤色），嘴巴（鳥嘴）拆成獨立零件
  5. 加獨立零件：眼睛、眉毛
  6. 加洛書 45 個點點（肚子上的九宮，每格一個零件）
  7. 照 ART 第 4 節命名，匯出 .glb，印出面數、檔案大小、節點清單

用法（建議用背景模式，不會動到開著的 Blender）：
  "C:\Program Files\Blender Foundation\Blender 5.2lender.exe" -b --factory-startup -P tools/blender/finish_lolo.py
  加上「-- --preview」會另外輸出預覽圖到 assets/source/lolo/preview-*.png
也可以在 Blender MCP 裡 exec()；那時只動自己建立的場景 lolo_work，不碰使用者原本的場景。
換一個 AI 模型，改 SRC 重跑就好。
"""
import math
import os

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "assets", "source", "lolo", "owl-tripo-p1.glb")
OUT = os.path.join(REPO, "game", "assets", "chars", "lolo.glb")

BODY_TRIS = 3600          # 減面目標（上限 3,800，留一點給補洞）
SRC_FACING = "+X"          # Tripo 輸出的臉朝 Blender 的 +X（2026-10-23 用 look 看過）

# 色票（草案，2026-10-23；從參考圖取色，等使用者確認後寫進 ART 第 2 節）
PALETTE = {
    "feather": "#a08f84",   # 羽毛灰褐
    "cream":   "#f1e6d2",   # 臉盤、領圈、肚子
    "patch":   "#6b4a2e",   # 翅膀斑點（和阿石的斑點同色）
    "orange":  "#e8913a",   # 嘴、腳
    "cheek":   "#f2a39a",   # 臉頰
    "iris":    "#c97a1e",   # 眼睛（琥珀）
    "pupil":   "#3a2010",   # 瞳孔
    "white":   "#ffffff",   # 眼睛高光
    "brow":    "#6b4a2e",   # 眉毛
    "fog":     "#9aa7b8",   # 洛書點點：未亮（--fog）；亮起由程式換成 --sun
}
# 貼圖顏色 → 類別。貼圖本身帶陰影，所以比色票暗；用「最接近哪個錨點」分類
ANCHORS = [
    ("feather", "#8f827c"), ("feather", "#907d6d"), ("feather", "#8f8077"),
    ("cream", "#c1b8a9"), ("cream", "#d8d0c4"),
    ("patch", "#674229"),
    ("orange", "#c67d31"), ("orange", "#bb6d1e"),
    ("pupil", "#401f05"),
    ("cheek", "#c98f84"),
]

# 洛書：從正面看，上排 4 9 2、中排 3 5 7、下排 8 1 6（看的人的左邊＝洛洛的右邊）
LOSHU_ROWS = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]
# 每格點點的位置（-1..1 的格子座標，像骰子）
DOTS = {
    1: [(0, 0)],
    2: [(-1, 1), (1, -1)],
    3: [(-1, 1), (0, 0), (1, -1)],
    4: [(-1, 1), (1, 1), (-1, -1), (1, -1)],
    5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)],
    6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)],
    7: [(-1, 1), (1, 1), (-1, 0), (0, 0), (1, 0), (-1, -1), (1, -1)],
    8: [(-1, 1), (0, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (0, -1), (1, -1)],
    9: [(x, y) for y in (1, 0, -1) for x in (-1, 0, 1)],
}


def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def srgb_to_linear(c):
    c = np.asarray(c, np.float32)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def log(step, msg):
    print(f"[{step}] {msg}")


# ---------- 0. 準備場景 ----------
def fresh_scene():
    if bpy.app.background:                     # 背景模式：用 --factory-startup 的空白場景
        sc = bpy.context.scene
    else:
        sc = bpy.data.scenes.get("lolo_work") or bpy.data.scenes.new("lolo_work")
        bpy.context.window.scene = sc
    for o in list(sc.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for me in [m for m in bpy.data.meshes if m.users == 0]:
        bpy.data.meshes.remove(me)
    return sc


def import_src(sc):
    bpy.ops.import_scene.gltf(filepath=SRC)
    meshes = [o for o in sc.objects if o.type == "MESH"]
    assert len(meshes) == 1, f"預期 1 個網格，實際 {len(meshes)}"
    o = meshes[0]
    for other in [x for x in sc.objects if x is not o]:
        bpy.data.objects.remove(other, do_unlink=True)
    img = next(n.image for n in o.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE")
    return o, img


# ---------- 1. 轉向、縮放 ----------
def normalize(o):
    me = o.data
    me.transform(o.matrix_world)
    o.parent = None
    o.matrix_world = Matrix.Identity(4)
    # 臉轉到 Blender 的 -Y（匯出成 glTF 就是 +Z）
    angle = {"+X": -math.pi / 2, "-X": math.pi / 2, "+Y": math.pi, "-Y": 0.0}[SRC_FACING]
    me.transform(Matrix.Rotation(angle, 4, "Z"))
    co = np.array([v.co[:] for v in me.vertices])
    lo, hi = co.min(0), co.max(0)
    s = 1.0 / (hi[2] - lo[2])
    me.transform(Matrix.Scale(s, 4))
    me.transform(Matrix.Translation((-(lo[0] + hi[0]) / 2 * s, -(lo[1] + hi[1]) / 2 * s, -lo[2] * s)))
    me.update()
    log(1, f"原始高度 {hi[2] - lo[2]:.4f} → 1.0（縮放 {s:.3f}），臉朝 {SRC_FACING} → -Y")


# ---------- 2. 焊接、減面 ----------
def weld(o):
    """AI 模型在貼圖接縫處是斷開的；先把重疊的頂點焊起來，才不會被當成破洞。"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    before = (len(bm.verts), sum(1 for e in bm.edges if e.is_boundary))
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-4)
    after = (len(bm.verts), sum(1 for e in bm.edges if e.is_boundary))
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    log(2, f"焊接：頂點 {before[0]} → {after[0]}、開口邊 {before[1]} → {after[1]}")


def decimate(o):
    before = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if before > BODY_TRIS:
        mod = o.modifiers.new("dec", "DECIMATE")
        mod.ratio = BODY_TRIS / before
        dg = bpy.context.evaluated_depsgraph_get()
        new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.remove(mod)
        old = o.data
        o.data = new
        bpy.data.meshes.remove(old)
    after = sum(len(p.vertices) - 2 for p in o.data.polygons)
    log(2, f"三角面 {before} → {after}")


# ---------- 3. 讀貼圖顏色、分類 ----------
def classify(o, img):
    """每個面取 4 個點的貼圖顏色平均 → 最接近的錨點 → 位置規則 → 鄰面投票去雜點。"""
    me = o.data
    W, H = img.size
    px = np.empty(W * H * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(H, W, 4)[:, :, :3]          # sRGB 圖，數值就是 sRGB
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers[0].data.foreach_get("uv", uv)
    uv = uv.reshape(-1, 2)
    names = [a[0] for a in ANCHORS]
    anc = np.array([hex_rgb(a[1]) for a in ANCHORS])
    cen, nor = face_info(o)
    labels = []
    for p in me.polygons:
        cu = uv[list(p.loop_indices)]
        m = cu.mean(0)
        samples = [m] + [m + (c - m) * 0.6 for c in cu]
        cols = [px[int(np.clip(u[1], 0, 0.9999) * H), int(np.clip(u[0], 0, 0.9999) * W)] for u in samples]
        c = np.mean(cols, 0)
        labels.append(names[int(((anc - c) ** 2).sum(1).argmin())])
    raw = {k: labels.count(k) for k in sorted(set(labels))}

    # 位置規則：貼圖的陰影會讓羽毛看起來像斑點、瞳孔
    for i, l in enumerate(labels):
        x, y, z = cen[i]
        nx, ny, nz = nor[i]
        front = ny < -0.2
        if l == "pupil" and not (front and z > 0.6):
            l = "feather"
        if l == "patch" and not (abs(nx) > 0.45 and 0.12 < z < 0.7):
            l = "feather"
        if l == "cheek" and not (front and 0.55 < z < 0.78 and abs(x) > 0.1):
            l = "cream"
        if l == "orange" and not (z < 0.15 or (front and z > 0.5)):
            l = "feather"
        labels[i] = l

    # 鄰面投票：周圍超過一半是同一色，就跟著換（去掉零星的雜色三角形）
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    nbrs = [[g.index for e in f.edges for g in e.link_faces if g is not f] for f in bm.faces]
    bm.free()
    for _ in range(2):
        new = labels[:]
        for i, nb in enumerate(nbrs):
            if not nb:
                continue
            vals = [labels[j] for j in nb]
            best = max(set(vals), key=vals.count)
            if best != labels[i] and vals.count(best) * 2 > len(vals):
                new[i] = best
        labels = new
    counts = {k: labels.count(k) for k in sorted(set(labels))}
    log(3, f"面的顏色分類：取色 {raw} → 規則＋投票後 {counts}")
    return labels


def face_info(o):
    me = o.data
    cen = np.array([p.center[:] for p in me.polygons])
    nor = np.array([p.normal[:] for p in me.polygons])
    return cen, nor


# ---------- 原點移到兩腳中間 ----------
def center_on_feet(o, labels):
    cen, _ = face_info(o)
    feet = [i for i, l in enumerate(labels) if l == "orange" and cen[i][2] < 0.15]
    fx, fy = cen[feet][:, 0].mean(), cen[feet][:, 1].mean()
    o.data.transform(Matrix.Translation((-fx, -fy, 0)))
    o.data.update()
    log(1, f"原點移到兩腳中間（腳的面 {len(feet)} 個，移動 x {-fx:+.3f}、y {-fy:+.3f}）")


# ---------- 4. 眼睛位置、塗掉 AI 眼睛 ----------
def find_eyes(o, labels):
    cen, nor = face_info(o)
    front = nor[:, 1] < -0.2
    eyes = {}
    for side, sign in (("L", 1), ("R", -1)):          # 洛洛的左邊是 +X（面向 -Y）
        pupil = [i for i, l in enumerate(labels)
                 if l == "pupil" and front[i] and cen[i][2] > 0.5 and np.sign(cen[i][0]) == sign]
        assert pupil, f"找不到 {side} 眼的瞳孔"
        c = cen[pupil].mean(0)
        # 眼睛＝瞳孔＋琥珀色的面；排除中間的鳥嘴（|x| < 0.06）
        ring = [i for i, l in enumerate(labels)
                if l in ("pupil", "orange") and front[i] and abs(cen[i][0]) > 0.06
                and np.linalg.norm(cen[i] - c) < 0.13 and cen[i][2] > 0.5]
        r = float(np.clip(np.percentile([np.linalg.norm(cen[i] - c) for i in ring], 90), 0.06, 0.11))
        n = Vector(nor[ring].mean(0)).normalized()
        eyes[side] = (Vector(c), n, r, ring)
        log(4, f"{side} 眼：中心 {tuple(round(v, 3) for v in c)}、半徑 {r:.3f}、AI 眼睛的面 {len(ring)} 個")
    for side in eyes:
        c, n, r, ring = eyes[side]
        for i in range(len(labels)):
            if labels[i] in ("pupil", "orange") and np.linalg.norm(cen[i] - np.array(c)) <= r * 1.05:
                labels[i] = "cream"
    return eyes


# ---------- 4. 鳥嘴拆成獨立零件 ----------
def split_beak(o, labels, eyes):
    cen, _ = face_info(o)
    mid_z = (eyes["L"][0].z + eyes["R"][0].z) / 2
    beak = {i for i, l in enumerate(labels)
            if l == "orange" and 0.4 < cen[i][2] < mid_z and abs(cen[i][0]) < 0.12 and cen[i][1] < -0.15}
    assert beak, "找不到鳥嘴"
    beak_center = Vector(cen[sorted(beak)].mean(0))
    keep_cen = np.array([c for i, c in enumerate(cen) if i not in beak])
    keep_lab = [l for i, l in enumerate(labels) if i not in beak]

    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    bm_beak = bm.copy()
    bm_beak.faces.ensure_lookup_table()
    bmesh.ops.delete(bm_beak, geom=[f for f in bm_beak.faces if f.index not in beak], context="FACES")
    me_beak = bpy.data.meshes.new("face_mouth")
    bm_beak.to_mesh(me_beak)
    bm_beak.free()

    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.index in beak], context="FACES")
    n_faces = len(bm.faces)
    holes = [e for e in bm.edges if e.is_boundary]
    bmesh.ops.holes_fill(bm, edges=holes, sides=0)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    added = len(bm.faces) - n_faces
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    # 補洞、三角化後面的順序會變 → 每個面用「最近的舊面」的顏色（補洞的面最近的是臉盤）
    cen2, _ = face_info(o)
    labels[:] = [keep_lab[int(((keep_cen - c) ** 2).sum(1).argmin())] for c in cen2]
    log(4, f"鳥嘴拆出 {len(beak)} 個面；身體補洞（開口邊 {len(holes)}）新增 {added} 個面")
    return me_beak, beak_center


# ---------- 貼面零件（眼睛、眉毛、點點都貼著身體表面） ----------
class Surface:
    def __init__(self, o):
        bm = bmesh.new()
        bm.from_mesh(o.data)
        self.tree = BVHTree.FromBMesh(bm)
        bm.free()

    def project(self, p, n, eps):
        hit = self.tree.ray_cast(p + n * 0.3, -n, 0.6)
        if hit[0] is None:
            return p + n * eps
        return hit[0] + n * eps


def frame(n):
    up = Vector((0, 0, 1))
    right = up.cross(n).normalized()          # 看的人的右邊（+X 附近）
    up = n.cross(right).normalized()
    return right, up


def fan(surface, name, base, n, c2d, pts2d, color_key, eps, dome_r, lift, inner_ring=False):
    """一片貼在表面上的扇形：每個點投影到身體表面，再往外推 eps＋圓頂高度。
    圓頂以 base 為中心、半徑 dome_r、最高 lift；同一個 base 的幾層會照順序疊起來。"""
    right, up = frame(n)

    def place(u, v):
        d = math.hypot(u, v) / dome_r
        return surface.project(base + right * u + up * v, n, eps + lift * max(0.0, 1 - d * d))

    bm = bmesh.new()
    cv = bm.verts.new(place(*c2d))
    ring = [bm.verts.new(place(u, v)) for u, v in pts2d]
    k = len(ring)
    if inner_ring:
        # 大片的（眼睛）中間多一圈，才貼得住彎曲的表面，不然身體會從三角形中間穿出來
        inner = [bm.verts.new(place((c2d[0] + u) / 2, (c2d[1] + v) / 2)) for u, v in pts2d]
        for i in range(k):
            j = (i + 1) % k
            bm.faces.new((cv, inner[i], inner[j]))
            bm.faces.new((inner[i], ring[i], ring[j]))
            bm.faces.new((inner[i], ring[j], inner[j]))
    else:
        for i in range(k):
            bm.faces.new((cv, ring[i], ring[(i + 1) % k]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me, color_key


def circle(r, seg, ox=0.0, oy=0.0, sx=1.0, sy=1.0, rot=0.0):
    out = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        x, y = math.cos(a) * r * sx, math.sin(a) * r * sy
        x, y = x * math.cos(rot) - y * math.sin(rot), x * math.sin(rot) + y * math.cos(rot)
        out.append((ox + x, oy + y))
    return out


def merge_meshes(name, parts):
    """把好幾片 (mesh, 顏色) 合成一個網格，回傳 (mesh, 每個面的顏色)。"""
    bm = bmesh.new()
    face_colors = []
    for me, key in parts:
        n0 = len(bm.faces)
        bm.from_mesh(me)
        face_colors += [key] * (len(bm.faces) - n0)
        bpy.data.meshes.remove(me)
    out = bpy.data.meshes.new(name)
    bm.to_mesh(out)
    bm.free()
    return out, face_colors


def make_eyes(surface, eyes):
    """照參考圖：大大的深褐瞳孔、外圈琥珀色、右上一大一小兩個高光。"""
    result = {}
    for side, (c, n, r, _) in eyes.items():
        lift = r * 0.18
        parts = [
            fan(surface, "iris", c, n, (0, 0), circle(r, 20), "iris", 0.006, r * 1.05, lift, True),
            fan(surface, "pupil", c, n, (0, 0), circle(r * 0.74, 18), "pupil", 0.011, r * 1.05, lift, True),
            fan(surface, "hl", c, n, (r * 0.3, r * 0.3), circle(r * 0.2, 10, ox=r * 0.3, oy=r * 0.3),
                "white", 0.016, r * 1.05, lift),
            fan(surface, "hl2", c, n, (-r * 0.3, -r * 0.32), circle(r * 0.09, 8, ox=-r * 0.3, oy=-r * 0.32),
                "white", 0.016, r * 1.05, lift),
        ]
        result[f"face_eye_{side}"] = (merge_meshes(f"face_eye_{side}", parts), c)
    return result


def make_brows(surface, eyes):
    """參考圖沒有眉毛；做成小小的深褐色短眉，平常不搶戲，換表情時才看得出來。"""
    result = {}
    for side, (c, n, r, _) in eyes.items():
        outward = 1 if side == "L" else -1      # +X 是洛洛的左邊
        right, up = frame(n)
        bc = c + up * (r * 1.12) + right * (outward * r * 0.12)
        pts = circle(r * 0.42, 12, sx=1.0, sy=0.24, rot=outward * 0.15)
        me, key = fan(surface, f"face_brow_{side}", bc, n, (0, 0), pts, "brow", 0.004, r * 0.5, 0.004)
        result[f"face_brow_{side}"] = ((me, [key] * len(me.polygons)), bc)
    return result


def add_cheeks(o, labels, surface, eyes):
    """參考圖的粉紅臉頰：貼在眼睛外下方，合併進身體（不是表情零件）。"""
    parts = []
    for side, (c, n, r, _) in eyes.items():
        outward = 1 if side == "L" else -1
        right, up = frame(n)
        cc = c + up * (-r * 0.95) + right * (outward * r * 0.75)
        parts.append(fan(surface, "cheek", cc, n, (0, 0), circle(r * 0.32, 12, sy=0.7), "cheek",
                         0.003, r * 0.32, 0.0))
    me, cols = merge_meshes("cheeks", parts)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.from_mesh(me)
    bm.to_mesh(o.data)
    bm.free()
    bpy.data.meshes.remove(me)
    labels += cols
    log(5, f"臉頰貼片 {len(cols)} 個面，合併進身體")


def make_loshu(o, labels, surface):
    cen, nor = face_info(o)
    belly = [i for i, l in enumerate(labels)
             if l == "cream" and nor[i][1] < -0.6 and 0.12 < cen[i][2] < 0.42]
    bc = Vector(cen[belly].mean(0))
    bn = Vector(nor[belly].mean(0)).normalized()
    width = cen[belly][:, 0].max() - cen[belly][:, 0].min()
    cell = width * 0.25                        # 九宮的一格
    dot_r = cell * 0.11
    spread = cell * 0.23                       # 同一格裡點和點的距離（比格子間距小很多，才看得出九格）
    right, up = frame(bn)
    cells = {}
    for row, nums in enumerate(LOSHU_ROWS):
        for col, num in enumerate(nums):
            cc = bc + right * ((col - 1) * cell) + up * ((1 - row) * cell)
            parts = []
            for dx, dy in DOTS[num]:
                dc = cc + right * (dx * spread) + up * (dy * spread)
                parts.append(fan(surface, "dot", dc, bn, (0, 0), circle(dot_r, 10), "fog",
                                 0.002, dot_r, dot_r * 0.9))
            cells[f"loshu_cell_{num}"] = (merge_meshes(f"loshu_cell_{num}", parts), cc)
    log(6, f"肚子中心 {tuple(round(v, 3) for v in bc)}、肚子寬 {width:.3f}、一格 {cell:.3f}、點半徑 {dot_r:.4f}")
    return cells


# ---------- 顏色寫進頂點色、材質 ----------
def make_material():
    mat = bpy.data.materials.get("lolo") or bpy.data.materials.new("lolo")
    mat.use_nodes = True
    nt = mat.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "Color"
    nt.links.new(attr.outputs[0], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    return mat


def paint(me, face_colors):
    a = me.color_attributes.get("Color") or me.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    lc = np.ones((len(me.loops), 4), np.float32)
    lin = {k: srgb_to_linear(hex_rgb(v)) for k, v in PALETTE.items()}
    for p in me.polygons:
        lc[list(p.loop_indices), :3] = lin[face_colors[p.index]]
    a.data.foreach_set("color", lc.ravel())
    me.color_attributes.active_color = a
    me.color_attributes.render_color_index = me.color_attributes.find("Color")
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])


def add_object(sc, name, me, origin, parent, mat):
    me.name = name
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    # 原點放在零件中心，程式縮放（眨眼、換表情）才會以中心為準
    me.transform(Matrix.Translation(-origin))
    o.location = origin
    o.parent = parent
    me.materials.clear()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = True
    return o


def export(sc, objs):
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    for o in sc.objects:
        o.select_set(o in objs)
    props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    want = dict(filepath=OUT, export_format="GLB", use_selection=True, export_yup=True,
                export_apply=True, export_texcoords=False, export_normals=True,
                export_vertex_color="MATERIAL", export_materials="EXPORT",
                export_animations=False, export_extras=False, export_cameras=False,
                export_lights=False, export_draco_mesh_compression_enable=False)
    # 一定要在 lolo_work 場景裡匯出，不然會把使用者原本場景的物件帶進去
    with bpy.context.temp_override(scene=sc, view_layer=sc.view_layers[0]):
        bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in props})


def main():
    sc = fresh_scene()
    body, img = import_src(sc)
    body.name = "body"
    normalize(body)
    weld(body)
    decimate(body)
    labels = classify(body, img)
    center_on_feet(body, labels)
    eyes = find_eyes(body, labels)
    me_beak, beak_center = split_beak(body, labels, eyes)

    surface = Surface(body)
    mat = make_material()
    root = bpy.data.objects.new("lolo", None)
    sc.collection.objects.link(root)

    loshu = make_loshu(body, labels, surface)     # 先找肚子位置（要在加臉頰之前，面的順序才對）
    add_cheeks(body, labels, surface, eyes)
    paint(body.data, labels)
    body.data.materials.clear()
    body.data.materials.append(mat)
    for p in body.data.polygons:
        p.use_smooth = True
    body.parent = root
    objs = [root, body]

    paint(me_beak, ["orange"] * len(me_beak.polygons))
    for p in me_beak.polygons:
        p.use_smooth = True
    beak = add_object(sc, "face_mouth", me_beak, beak_center, root, mat)
    for p in beak.data.polygons:
        p.use_smooth = True                    # 鳥嘴是 AI 的圓滑曲面，保持平滑
    objs.append(beak)

    for name, ((me, cols), origin) in {**make_eyes(surface, eyes), **make_brows(surface, eyes), **loshu}.items():
        paint(me, cols)
        objs.append(add_object(sc, name, me, Vector(origin), root, mat))

    bpy.data.images.remove(img)
    export(sc, objs)

    # ---------- 7. 報告 ----------
    total = 0
    for o in objs:
        if o.type == "MESH":
            t = sum(len(p.vertices) - 2 for p in o.data.polygons)
            total += t
            log(7, f"{o.name:14s} 三角面 {t:5d}")
    co = np.array([(o.matrix_world @ v.co)[:] for o in objs if o.type == "MESH" for v in o.data.vertices])
    lo, hi = co.min(0), co.max(0)
    log(7, f"三角面合計 {total}（上限 5,000）；身體 {sum(len(p.vertices) - 2 for p in body.data.polygons)}（上限 3,800）")
    log(7, f"包圍盒 x {lo[0]:+.3f}..{hi[0]:+.3f}  y {lo[1]:+.3f}..{hi[1]:+.3f}  z {lo[2]:+.3f}..{hi[2]:+.3f}")
    log(7, f"匯出 {OUT}：{os.path.getsize(OUT) / 1024:.1f} KB（上限 300 KB）")
    render_previews(sc, objs)


def render_previews(sc, objs):
    """背景模式用：從正面、側面、斜前方各拍一張（Workbench，顯示頂點色）。"""
    import sys
    if "--preview" not in sys.argv:
        return
    sh = sc.display.shading
    sc.render.engine = "BLENDER_WORKBENCH"
    sh.light = "STUDIO"
    sh.color_type = "VERTEX"
    sc.render.resolution_x = sc.render.resolution_y = 512
    sc.render.film_transparent = False
    sc.world = sc.world or bpy.data.worlds.new("w")
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.35
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    sc.camera = cam
    target = Vector((0, 0.15, 0.5))
    for name, d in {"front": (0, -1, 0.15), "side": (1, 0, 0.1), "three_quarter": (0.7, -1, 0.35),
                    "back": (0, 1, 0.15)}.items():
        dv = Vector(d).normalized()
        cam.location = target + dv * 4
        cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(REPO, "assets", "source", "lolo", f"preview-{name}.png")
        bpy.ops.render.render(write_still=True)
    log(8, "預覽圖已輸出到 assets/source/lolo/preview-*.png")


if __name__ == "__main__":
    main()
