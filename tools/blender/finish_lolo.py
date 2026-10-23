r"""洛洛（領角鴞）模型整理腳本（specs/002-lolo-character/plan.md 第 4 節）。

把 Tripo 轉出來的 AI 模型整理成遊戲用的 lolo.glb：
  1. 轉向、縮放：面向 +Z（glTF）、高度 1.0、原點在兩腳中間的地面
  2. 焊接接縫、減面（身體 ≤ 3,800 個三角面）。試過拉普拉斯磨平：耳羽變尖刺、腳變薄片，不用
  3. 顏色：讀貼圖顏色 → 色票 → 清掉零碎色塊 → 頂點色（邊界柔和）；刪掉貼圖
  4. 去掉 AI 畫的眼睛（塗成臉盤色），鳥嘴拆成獨立零件
  5. 翅膀：換深一階的顏色、邊緣壓一道淺溝、加乾淨的圓斑點，看得出和身體分開
  6. 加獨立零件：眼睛、眉毛；臉頰合併進身體
  7. 洛書井字木牌（肚子上）：木條分成九格；每格平常是一個小圓，點亮時換成金色點數
  8. 照 ART 第 4 節命名，匯出 .glb，印出面數、檔案大小、節點清單

節點：body、face_eye_L/R、face_brow_L/R、face_mouth、acc_loshu（木牌）、
      loshu_slot_1～9（未點亮的小圓）、loshu_cell_1～9（點亮後的金色點點，平常隱藏）

用法（建議用背景模式，不會動到開著的 Blender）：
  blender -b --factory-startup -P tools/blender/finish_lolo.py
  （blender 在 C:/Program Files/Blender Foundation/Blender 5.2/blender.exe）
  加上「-- --preview」會另外輸出預覽圖到 assets/source/lolo/preview-*.png（遊戲的暖色光）
也可以在 Blender MCP 裡 exec()；那時只動自己建立的場景 lolo_work，不碰使用者原本的場景。
換一個 AI 模型，改 SRC 重跑就好。
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "assets", "source", "lolo", "owl-tripo-p1.glb")
OUT = os.path.join(REPO, "game", "assets", "chars", "lolo.glb")

BODY_TRIS = 3450          # 減面目標（上限 3,800；留給補洞、臉頰、翅膀斑點）
SRC_FACING = "+X"         # Tripo 輸出的臉朝 Blender 的 +X（2026-10-23 用 look 看過）
BADGE_SIZE = 0.27         # 洛書木牌邊長（洛洛高 1.0）
WING_SPOTS = [(0.02, 0.04, 0.034), (-0.035, -0.035, 0.028), (0.045, -0.06, 0.022)]   # 翅膀斑點：往後、往上、半徑

# 色票（草案，2026-10-23；從參考圖取色，等使用者確認後寫進 ART 第 2 節）
PALETTE = {
    "feather": "#a08f84",     # 羽毛灰褐
    "wing": "#8c7a6d",        # 翅膀（比羽毛深一階，看得出分開）
    "wing_edge": "#6e5e54",   # 翅膀邊緣的淺溝
    "cream": "#f1e6d2",       # 臉盤、領圈、肚子
    "patch": "#6b4a2e",       # 翅膀斑點（和阿石的斑點同色）
    "orange": "#e8913a",      # 嘴、腳
    "cheek": "#f2a39a",       # 臉頰
    "iris": "#c97a1e",        # 眼睛（琥珀）
    "pupil": "#3a2010",       # 瞳孔
    "white": "#ffffff",       # 眼睛高光
    "brow": "#6b4a2e",        # 眉毛
    "wood": "#c8955a",        # 洛書木牌
    "wood_dark": "#8a5a2b",   # 木牌上分格的木條
    "slot": "#f1e6d2",        # 未點亮的小圓（米白，像鑲在木頭上）
    "sun": "#ffd23f",         # 點亮的點點（--sun）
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


# ---------- 3. 讀貼圖顏色、分類、清掉零碎色塊 ----------
def face_info(o):
    me = o.data
    cen = np.array([p.center[:] for p in me.polygons])
    nor = np.array([p.normal[:] for p in me.polygons])
    return cen, nor


def face_neighbors(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()
    nb = [[g.index for e in f.edges for g in e.link_faces if g is not f] for f in bm.faces]
    bm.free()
    return nb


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
    nbrs = face_neighbors(me)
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


def clean_islands(o, labels, min_faces=20, keep=("pupil", "orange", "cheek")):
    """顏色相同、連在一起的一塊如果太小（斑駁的來源），就換成周圍最多的顏色。"""
    nbrs = face_neighbors(o.data)
    changed = 0
    for _ in range(3):
        seen = [False] * len(labels)
        for s0 in range(len(labels)):
            if seen[s0]:
                continue
            lab = labels[s0]
            comp, k = [s0], 0
            seen[s0] = True
            while k < len(comp):
                for j in nbrs[comp[k]]:
                    if not seen[j] and labels[j] == lab:
                        seen[j] = True
                        comp.append(j)
                k += 1
            if len(comp) >= min_faces or lab in keep:
                continue
            cs = set(comp)
            border = [labels[j] for i in comp for j in nbrs[i] if j not in cs]
            if border:
                new = max(set(border), key=border.count)
                for i in comp:
                    labels[i] = new
                changed += len(comp)
    log(3, f"清掉零碎色塊：{changed} 個面換成周圍的顏色")


# ---------- 原點移到兩腳中間 ----------
def center_on_feet(o, labels):
    cen, _ = face_info(o)
    feet = [i for i, l in enumerate(labels) if l == "orange" and cen[i][2] < 0.15]
    fx, fy = cen[feet][:, 0].mean(), cen[feet][:, 1].mean()
    o.data.transform(Matrix.Translation((-fx, -fy, 0)))
    o.data.update()
    log(1, f"原點移到兩腳中間（腳的面 {len(feet)} 個，移動 x {-fx:+.3f}、y {-fy:+.3f}）")


# ---------- 4. 眼睛位置、塗掉 AI 眼睛；鳥嘴拆出來 ----------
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
        log(4, f"{side} 眼：中心 {tuple(round(float(v), 3) for v in c)}、半徑 {r:.3f}、AI 眼睛的面 {len(ring)} 個")
    for side in eyes:
        c, n, r, ring = eyes[side]
        for i in range(len(labels)):
            if labels[i] in ("pupil", "orange") and np.linalg.norm(cen[i] - np.array(c)) <= r * 1.05:
                labels[i] = "cream"
    return eyes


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


# ---------- 5. 翅膀 ----------
def mark_wings(o, labels):
    """側面朝外的羽毛＝翅膀，換深一階的顏色；AI 畫的模糊斑點一起蓋掉（之後補乾淨的圓斑）。"""
    cen, nor = face_info(o)
    for i, l in enumerate(labels):
        if l in ("feather", "patch") and abs(nor[i][0]) > 0.55 and 0.12 < cen[i][2] < 0.62 and cen[i][1] > -0.2:
            labels[i] = "wing"
    labels[:] = ["feather" if l == "patch" else l for l in labels]
    clean_islands(o, labels, min_faces=25)
    wings = {}
    for side, sign in (("L", 1), ("R", -1)):
        idx = [i for i, l in enumerate(labels) if l == "wing" and np.sign(cen[i][0]) == sign]
        wings[side] = (Vector(cen[idx].mean(0)), Vector(nor[idx].mean(0)).normalized(), len(idx))
        log(5, f"{side} 翅膀：{len(idx)} 個面，中心 {tuple(round(float(v), 3) for v in cen[idx].mean(0))}")
    return wings


def groove_wings(o, labels, depth=0.006):
    """翅膀和身體交界的頂點往內壓一點（淺溝），回傳這些頂點，上色時塗深色。"""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.normal_update()
    edge = []
    for v in bm.verts:
        labs = {labels[f.index] for f in v.link_faces}
        if "wing" in labs and len(labs) > 1:
            edge.append(v.index)
    bm.verts.ensure_lookup_table()
    for i in edge:
        v = bm.verts[i]
        v.co -= v.normal * depth
    bm.to_mesh(o.data)
    bm.free()
    o.data.update()
    log(5, f"翅膀邊緣壓溝：{len(edge)} 個頂點，深 {depth}")
    return set(edge)


# ---------- 貼面零件（眼睛、眉毛、臉頰、斑點都貼著身體表面） ----------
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


def merge_into(o, labels, parts):
    """把貼片 (mesh, 顏色) 合併進身體，顏色接在 labels 後面。"""
    me, cols = merge_meshes("decals", parts)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.from_mesh(me)
    bm.to_mesh(o.data)
    bm.free()
    bpy.data.meshes.remove(me)
    labels += cols
    return len(cols)


def make_eyes(surface, eyes):
    """照參考圖：大大的深褐瞳孔、外圈琥珀色、右上一大一小兩個高光。"""
    result = {}
    for side, (c, n, r, _) in eyes.items():
        lift = r * 0.18
        parts = [
            fan(surface, "iris", c, n, (0, 0), circle(r, 20), "iris", 0.009, r * 1.05, lift, True),
            fan(surface, "pupil", c, n, (0, 0), circle(r * 0.74, 18), "pupil", 0.015, r * 1.05, lift, True),
            fan(surface, "hl", c, n, (r * 0.3, r * 0.3), circle(r * 0.2, 10, ox=r * 0.3, oy=r * 0.3),
                "white", 0.021, r * 1.05, lift),
            fan(surface, "hl2", c, n, (-r * 0.3, -r * 0.32), circle(r * 0.09, 8, ox=-r * 0.3, oy=-r * 0.32),
                "white", 0.021, r * 1.05, lift),
        ]
        result[f"face_eye_{side}"] = (merge_meshes(f"face_eye_{side}", parts), c)
    return result


def inset_under_eyes(o, eyes, depth=0.014):
    """AI 模型原本的眼睛是凸起的，會從眼睛貼片中間頂出來；貼片做好之後，把底下的身體往內壓。"""
    me = o.data
    moved = 0
    for c, n, r, _ in eyes.values():
        for v in me.vertices:
            d = v.co - c
            if (d - n * d.dot(n)).length < r * 0.98 and abs(d.dot(n)) < r:
                v.co -= n * depth
                moved += 1
    me.update()
    log(4, f"眼睛底下的身體往內壓 {depth}：{moved} 個頂點")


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
    log(6, f"臉頰貼片 {merge_into(o, labels, parts)} 個面，合併進身體")


def add_wing_spots(o, labels, surface, wings):
    parts = []
    for side, (c, n, _) in wings.items():
        right, up = frame(n)
        back = 1 if right.y > 0 else -1          # 「往後」一律是 +Y，兩邊的斑點才會對稱
        for u, v, r in WING_SPOTS:
            p = c + right * (u * back) + up * v
            parts.append(fan(surface, "spot", p, n, (0, 0), circle(r, 14, sy=1.2), "patch", 0.003, r, 0.0))
    log(5, f"翅膀圓斑 {merge_into(o, labels, parts)} 個面，合併進身體")


# ---------- 7. 洛書井字木牌 ----------
def box_mesh(name, center, size):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.translate(bm, vec=center, verts=bm.verts)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def dome_mesh(name, items, front_y):
    """木牌正面的小圓頂（扇形）：items＝[(x, z, 半徑, 高度, 分段)]，木牌座標（正面朝 -Y）。"""
    bm = bmesh.new()
    for cx, cz, r, h, seg in items:
        c = bm.verts.new((cx, front_y - h, cz))
        ring = [bm.verts.new((cx + r * math.cos(2 * math.pi * i / seg), front_y - 0.0004,
                              cz + r * math.sin(2 * math.pi * i / seg))) for i in range(seg)]
        for i in range(seg):
            bm.faces.new((c, ring[i], ring[(i + 1) % seg]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return me


def make_badge(o, labels, surface):
    cen, nor = face_info(o)
    belly = [i for i, l in enumerate(labels)
             if l == "cream" and nor[i][1] < -0.6 and 0.12 < cen[i][2] < 0.42]
    bz = float(cen[belly][:, 2].mean())
    loc, hit_n = surface.tree.ray_cast(Vector((0, -2, bz)), Vector((0, 1, 0)), 5.0)[:2]
    n = (hit_n + Vector((0, -0.25, 0))).normalized()    # 順著肚子的弧度，側面才不會浮起來
    right, up = frame(n)
    M = Matrix((right, -n, up)).transposed().to_4x4()   # 木牌座標：X 右、-Y 朝外、Z 上
    T, S, margin = 0.03, BADGE_SIZE, 0.022
    center = loc - n * (T * 0.35)                       # 中間嵌進肚子，上下緣才貼得住（肚子是彎的）
    to_world = Matrix.Translation(center) @ M
    front = -T / 2
    inner = S - 2 * margin
    cell = inner / 3

    # 木牌本體＋井字木條 → acc_loshu
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(S, T, S), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.012, segments=2, affect="EDGES", profile=0.5)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    plate = bpy.data.meshes.new("plate")
    bm.to_mesh(plate)
    bm.free()
    bw, bh = 0.007, 0.005
    bars = []
    for k in (-0.5, 0.5):
        bars.append((box_mesh("bar", (k * cell, front - bh / 2, 0), (bw, bh, inner)), "wood_dark"))
        bars.append((box_mesh("bar", (0, front - bh / 2, k * cell), (inner, bh, bw)), "wood_dark"))
    me_plate, plate_cols = merge_meshes("acc_loshu", [(plate, "wood")] + bars)
    me_plate.transform(to_world)
    out = {"acc_loshu": ((me_plate, plate_cols), center)}

    # 每一格：未點亮的小圓（slot）、點亮後的金色點點（cell）
    spread, dot_r, slot_r = cell * 0.27, cell * 0.085, cell * 0.13
    for row, nums in enumerate(LOSHU_ROWS):
        for col, num in enumerate(nums):
            cx, cz = (col - 1) * cell, (1 - row) * cell
            cw = to_world @ Vector((cx, front, cz))
            slot = dome_mesh(f"loshu_slot_{num}", [(cx, cz, slot_r, 0.003, 12)], front)
            slot.transform(to_world)
            out[f"loshu_slot_{num}"] = ((slot, ["slot"] * len(slot.polygons)), cw)
            dots = dome_mesh(f"loshu_cell_{num}", [(cx + dx * spread, cz + dy * spread, dot_r, dot_r * 0.8, 8)
                                                    for dx, dy in DOTS[num]], front - 0.0006)
            dots.transform(to_world)
            out[f"loshu_cell_{num}"] = ((dots, ["sun"] * len(dots.polygons)), cw)
    log(7, f"洛書木牌：中心 {tuple(round(float(v), 3) for v in center)}、邊長 {S}、一格 {cell:.3f}、"
           f"點半徑 {dot_r:.4f}、小圓半徑 {slot_r:.4f}")
    return out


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
    """零件用「面角色」：每個面一種顏色，邊界清楚（眼睛、木牌）。"""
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


def paint_soft(me, face_colors, dark_verts=()):
    """身體用「頂點色」：每個頂點取周圍面的平均色，色塊邊界變成柔和漸層，不是鋸齒。"""
    lin = {k: srgb_to_linear(hex_rgb(v)) for k, v in PALETTE.items()}
    acc = np.zeros((len(me.vertices), 3))
    cnt = np.zeros(len(me.vertices))
    for p in me.polygons:
        for v in p.vertices:
            acc[v] += lin[face_colors[p.index]]
            cnt[v] += 1
    col = np.ones((len(me.vertices), 4), np.float32)
    col[:, :3] = acc / np.maximum(cnt, 1)[:, None]
    for v in dark_verts:
        col[v, :3] = lin["wing_edge"]
    a = me.color_attributes.new("Color", "BYTE_COLOR", "POINT")
    a.data.foreach_set("color", col.ravel())
    me.color_attributes.active_color = a
    me.color_attributes.render_color_index = me.color_attributes.find("Color")
    while me.uv_layers:
        me.uv_layers.remove(me.uv_layers[0])


def add_object(sc, name, me, origin, parent, mat, smooth_shade=True):
    me.name = name
    o = bpy.data.objects.new(name, me)
    sc.collection.objects.link(o)
    # 原點放在零件中心，程式縮放（眨眼、換表情、點亮時彈一下）才會以中心為準
    me.transform(Matrix.Translation(-origin))
    o.location = origin
    o.parent = parent
    me.materials.clear()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth_shade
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
    clean_islands(body, labels)
    center_on_feet(body, labels)
    eyes = find_eyes(body, labels)
    me_beak, beak_center = split_beak(body, labels, eyes)
    wings = mark_wings(body, labels)
    groove = groove_wings(body, labels)

    surface = Surface(body)
    badge = make_badge(body, labels, surface)       # 先找肚子位置（要在合併貼片之前，面的順序才對）
    face_parts = {**make_eyes(surface, eyes), **make_brows(surface, eyes)}
    inset_under_eyes(body, eyes)                    # 眼睛做好之後才壓，貼片的位置不受影響
    add_cheeks(body, labels, surface, eyes)
    add_wing_spots(body, labels, surface, wings)

    mat = make_material()
    root = bpy.data.objects.new("lolo", None)
    sc.collection.objects.link(root)
    paint_soft(body.data, labels, groove)
    body.data.materials.clear()
    body.data.materials.append(mat)
    for p in body.data.polygons:
        p.use_smooth = True
    body.parent = root
    objs = [root, body]

    paint(me_beak, ["orange"] * len(me_beak.polygons))
    objs.append(add_object(sc, "face_mouth", me_beak, beak_center, root, mat))
    for name, ((me, cols), origin) in {**face_parts, **badge}.items():
        paint(me, cols)
        objs.append(add_object(sc, name, me, Vector(origin), root, mat, smooth_shade=(name != "acc_loshu")))

    bpy.data.images.remove(img)
    export(sc, objs)

    # ---------- 8. 報告 ----------
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == "MESH"}
    for name in ("body", "face_mouth", "face_eye_L", "face_eye_R", "face_brow_L", "face_brow_R", "acc_loshu"):
        log(8, f"{name:12s} 三角面 {tris[name]:5d}")
    log(8, f"loshu_slot_1～9 三角面 {sum(v for k, v in tris.items() if k.startswith('loshu_slot'))}；"
           f"loshu_cell_1～9 三角面 {sum(v for k, v in tris.items() if k.startswith('loshu_cell'))}")
    co = np.array([(o.matrix_world @ v.co)[:] for o in objs if o.type == "MESH" for v in o.data.vertices])
    lo, hi = co.min(0), co.max(0)
    log(8, f"三角面合計 {sum(tris.values())}（上限 5,000）；身體 {tris['body']}（上限 3,800）")
    log(8, f"包圍盒 x {lo[0]:+.3f}..{hi[0]:+.3f}  y {lo[1]:+.3f}..{hi[1]:+.3f}  z {lo[2]:+.3f}..{hi[2]:+.3f}")
    log(8, f"匯出 {OUT}：{os.path.getsize(OUT) / 1024:.1f} KB（上限 300 KB）")
    render_previews(sc, objs)


def render_previews(sc, objs):
    """背景模式用：遊戲的暖色光（暖色主光＋天空色環境光＋淺米色地面），拍全身 4 張＋木牌特寫 2 張。"""
    if "--preview" not in sys.argv:
        return
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            sc.render.engine = eng
            break
        except TypeError:
            continue
    sc.view_settings.view_transform = "Standard"   # 顏色才會和色票一樣
    sc.world = bpy.data.worlds.new("sky")
    sc.world.use_nodes = True
    bg = next(n for n in sc.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (*srgb_to_linear(hex_rgb("#bfe6ff")), 1)
    bg.inputs[1].default_value = 0.9
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy, sun.data.color, sun.data.angle = 3.2, (1.0, 0.95, 0.86), 0.35
    sun.rotation_euler = (math.radians(50), math.radians(-20), math.radians(-35))
    sc.collection.objects.link(sun)
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=4)
    gme = bpy.data.meshes.new("ground")
    bm.to_mesh(gme)
    bm.free()
    gmat = bpy.data.materials.new("ground")
    gmat.use_nodes = True
    next(n for n in gmat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"].default_value = (
        *srgb_to_linear(hex_rgb("#f3e3b5")), 1)
    gme.materials.append(gmat)
    sc.collection.objects.link(bpy.data.objects.new("ground", gme))
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    sc.collection.objects.link(cam)
    sc.camera = cam
    by = {o.name: o for o in objs}

    def lit(cells):
        for k in range(1, 10):
            by[f"loshu_cell_{k}"].hide_render = k not in cells
            by[f"loshu_slot_{k}"].hide_render = k in cells

    def shoot(name, target, d, scale, res):
        dv = Vector(d).normalized()
        cam.location = target + dv * 4
        cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        sc.render.resolution_x = sc.render.resolution_y = res
        sc.render.filepath = os.path.join(REPO, "assets", "source", "lolo", f"preview-{name}.png")
        bpy.ops.render.render(write_still=True)

    lit(set())                                      # 遊戲一開始：九格都還沒亮
    body_c = Vector((0, 0.15, 0.48))
    for name, d in {"front": (0, -1, 0.15), "three_quarter": (0.7, -1, 0.35), "side": (1, 0, 0.1),
                    "back": (0, 1, 0.15)}.items():
        shoot(name, body_c, d, 1.3, 640)
    badge_c = by["acc_loshu"].matrix_world.translation.copy()
    shoot("badge-unlit", badge_c, (0, -1, 0.1), 0.36, 480)
    lit({1, 5, 9})                                  # 對角線 1＋5＋9＝15
    shoot("badge-lit", badge_c, (0, -1, 0.1), 0.36, 480)
    shoot("lit-three_quarter", body_c, (0.7, -1, 0.35), 1.3, 640)
    log(9, "預覽圖已輸出到 assets/source/lolo/preview-*.png")


if __name__ == "__main__":
    main()
