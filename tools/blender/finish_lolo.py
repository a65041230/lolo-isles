r"""洛洛（領角鴞）模型整理腳本（specs/002-lolo-character/plan.md 第 4 節）。

把 Tripo 轉出來的 AI 模型整理成遊戲用的 lolo.glb：
  1. 轉向、縮放：面向 +Z（glTF）、高度 1.0、原點在兩腳中間的地面
  2. 焊接接縫 → 體素重建成密網格、用權重磨平（耳羽、腳、尾巴保護）→ 減面（身體 ≤ 3,800）
     → 把密網格的光滑法線借給低面數身體
  3. 顏色：讀 AI 貼圖 → 色票 → 搬到密網格、清掉零碎色塊 → 烘成一張 512 貼圖（邊界是平滑曲線）
  4. 去掉 AI 畫的眼睛（塗成臉盤色），鳥嘴改成自己做的水滴形零件
  5. 翅膀：換深一階的顏色、深色描邊、乾淨的圓斑點（都畫在貼圖裡），看得出和身體分開
  6. 加獨立零件：眼睛、眉毛；臉頰畫在貼圖裡；最後烘焙環境遮蔽（AO）疊進貼圖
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
TEX_OUT = os.path.join(REPO, "assets", "source", "lolo", "lolo-body-baked.png")   # 烘焙結果（檢查用；glb 裡已內嵌）
TEX_SIZE = 512
TEX_NOAO_OUT = os.path.join(REPO, "assets", "source", "lolo", "lolo-body-baked-noao.png")   # 沒有 AO 的版本（對比用）
AO_DISTANCE = 0.2         # 環境遮蔽的範圍（洛洛高 1.0）
AO_SAMPLES = 128          # 烘焙取樣數（越多越不會有雜點）
AO_STRENGTH = 0.6         # 疊進貼圖的強度：0＝不疊、1＝照算出來的全疊
# three.js r128 的 ACESFilmicToneMapping（Stephen Hill 的近似，GLSL 的 mat3 是直行，這裡已轉成橫列）
ACES_IN = [[0.59719, 0.35458, 0.04823], [0.07600, 0.90834, 0.01566], [0.02840, 0.13383, 0.83777]]
ACES_TUNED = (0.8, 1.15)  # 對比圖第 4 格：ACES 曝光 0.8、飽和度 1.15（補回 ACES 吃掉的顏色）
ACES_OUT = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]]

BODY_TRIS = 3450          # 減面目標（上限 3,800；留給補洞、臉頰、翅膀斑點）
VOXEL_SIZE = 0.008        # 體素重建的格子大小（洛洛高 1.0 → 約 7～8 萬面的密網格）
DENSE_SMOOTH = 30         # 在密網格上磨平的次數（耳羽、腳、尾巴用權重保護，不會被磨掉）
ROUGHNESS = 0.55          # 材質粗糙度：0.55＝軟膠玩具的微光；1.0＝完全霧面（ART 第 3 節原本的寫法）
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


def linear_to_srgb(c):
    c = np.clip(np.asarray(c, np.float32), 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def aces_r128(c, exposure=1.0):
    """和遊戲裡 renderer.toneMapping = THREE.ACESFilmicToneMapping 一樣的算法（輸入、輸出都是線性）。"""
    c = np.asarray(c, np.float32) * exposure / 0.6
    c = c @ np.array(ACES_IN, np.float32).T
    c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081)
    return np.clip(c @ np.array(ACES_OUT, np.float32).T, 0.0, 1.0)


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
        mod.use_collapse_triangulate = True
        dg = bpy.context.evaluated_depsgraph_get()
        new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.remove(mod)
        old = o.data
        o.data = new
        bpy.data.meshes.remove(old)
    after = sum(len(p.vertices) - 2 for p in o.data.polygons)
    log(2, f"三角面 {before} → {after}")


def apply_modifiers(o):
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    old = o.data
    o.data = new
    bpy.data.meshes.remove(old)


def rebuild_smooth(sc, src):
    """AI 模型的網格粗、三角形大小不一，直接磨平會把耳羽和腳磨壞。
    改成：先重建成很密、很均勻的網格（體素重建）→ 在密網格上輕輕磨平 → 再減面。
    回傳 (dense, body)：dense 只用來借光滑的法線，不會匯出。"""
    dense = bpy.data.objects.new("dense", src.data.copy())
    sc.collection.objects.link(dense)
    rm = dense.modifiers.new("remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = VOXEL_SIZE
    rm.adaptivity = 0.0
    apply_modifiers(dense)

    # 磨平的權重：身體 1；耳羽（頂端）、腳（底部）、尾巴（後面）只磨一點點
    def ss(a, b, x):
        t = min(max((x - a) / (b - a), 0.0), 1.0)
        return t * t * (3 - 2 * t)

    vg = dense.vertex_groups.new(name="smooth_w")
    for v in dense.data.vertices:
        x, y, z = v.co
        w = (1 - 0.9 * ss(0.80, 0.88, z)) * (1 - 0.9 * (1 - ss(0.07, 0.14, z))) * (1 - 0.7 * ss(0.40, 0.50, y))
        vg.add([v.index], w, "REPLACE")
    # 用簡單平均磨平（穩定）；試過拉普拉斯磨平（LAPLACIANSMOOTH），密網格上會出現細碎的皺紋
    sm = dense.modifiers.new("smooth", "SMOOTH")
    sm.factor = 0.6
    sm.iterations = DENSE_SMOOTH
    sm.vertex_group = "smooth_w"
    apply_modifiers(dense)
    for p in dense.data.polygons:
        p.use_smooth = True
    log(2, f"體素重建（格子 {VOXEL_SIZE}）＋磨平 {DENSE_SMOOTH} 次：密網格 {len(dense.data.polygons)} 面")
    body = bpy.data.objects.new("body", dense.data.copy())
    sc.collection.objects.link(body)
    decimate(body)
    return dense, body


def transfer_labels(src, src_labels, dst):
    """顏色是在原本的 AI 模型上（有貼圖）分好的；新網格的每個面用「最近的原本的面」的顏色。"""
    bm = bmesh.new()
    bm.from_mesh(src.data)
    tree = BVHTree.FromBMesh(bm)
    bm.free()
    return [src_labels[tree.find_nearest(p.center)[2]] for p in dst.data.polygons]


def smooth_normals_from(o, dense):
    """把密網格的「表面朝向」（法線）借給低面數模型：面數不變，光影看起來像高面數一樣圓潤。"""
    bm = bmesh.new()
    bm.from_mesh(dense.data)
    bm.normal_update()
    bm.faces.ensure_lookup_table()
    tree = BVHTree.FromBMesh(bm)
    normals = []
    for v in o.data.vertices:
        loc, _, idx, _ = tree.find_nearest(v.co)
        f = bm.faces[idx]
        n = Vector()
        for fv in f.verts:
            n += fv.normal / max((fv.co - loc).length, 1e-6)
        normals.append(n.normalized())
    bm.free()
    o.data.normals_split_custom_set_from_vertices(normals)
    log(8, f"光滑法線：{len(normals)} 個頂點從密網格借法線")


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


def smooth_labels(o, labels, iters=15):
    """顏色邊界磨平：每個面的顏色變成「周圍各顏色的比例」，反覆平均後取最多的那個。
    邊界會從原本 AI 模型大三角形的鋸齒，變成順的曲線（作用像把色塊的輪廓磨圓）。"""
    me = o.data
    keys = sorted(set(labels))
    pos = {k: i for i, k in enumerate(keys)}
    F, V, C = len(me.polygons), len(me.vertices), len(keys)
    ls = np.empty(F, np.int32)
    lt = np.empty(F, np.int32)
    me.polygons.foreach_get("loop_start", ls)
    me.polygons.foreach_get("loop_total", lt)
    loop_v = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", loop_v)
    loop_f = np.empty(len(me.loops), np.int32)
    for i in range(F):
        loop_f[ls[i]:ls[i] + lt[i]] = i
    val = np.zeros((F, C), np.float32)
    val[np.arange(F), [pos[l] for l in labels]] = 1.0
    cnt_v = np.maximum(np.bincount(loop_v, minlength=V), 1).astype(np.float32)
    for _ in range(iters):
        vv = np.zeros((V, C), np.float32)
        np.add.at(vv, loop_v, val[loop_f])
        vv /= cnt_v[:, None]
        fv = np.zeros((F, C), np.float32)
        np.add.at(fv, loop_f, vv[loop_v])
        val = fv / lt[:, None]
    new = [keys[i] for i in val.argmax(1)]
    changed = sum(1 for a, b in zip(labels, new) if a != b)
    labels[:] = new
    log(3, f"顏色邊界磨平 {iters} 次：{changed} 個面換色")


def clean_belly(o, labels):
    """參考圖的肚子是一塊乾淨的米白橢圓；中央被 AI 貼圖陰影誤判成灰色的面改回米白。"""
    cen, nor = face_info(o)
    cnt = 0
    for i, l in enumerate(labels):
        x, y, z = cen[i]
        if l == "feather" and nor[i][1] < -0.45 and (x / 0.24) ** 2 + ((z - 0.29) / 0.2) ** 2 < 1.0:
            labels[i] = "cream"
            cnt += 1
    log(3, f"肚子中央改回米白：{cnt} 個面")


# ---------- 原點移到兩腳中間 ----------
def center_on_feet(o, labels, others=()):
    """原點移到兩腳中間的地面；others（密網格）跟著一起移，借法線時位置才對得上。"""
    cen, _ = face_info(o)
    feet = [i for i, l in enumerate(labels) if l == "orange" and cen[i][2] < 0.15]
    fx, fy = cen[feet][:, 0].mean(), cen[feet][:, 1].mean()
    fz = min(v.co.z for v in o.data.vertices)
    for x in (o, *others):
        x.data.transform(Matrix.Translation((-fx, -fy, -fz)))
        x.data.update()
    log(1, f"原點移到兩腳中間（腳的面 {len(feet)} 個，移動 x {-fx:+.3f}、y {-fy:+.3f}、z {-fz:+.3f}）")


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


def make_beak(o, labels, eyes):
    """鳥嘴不從身體剪（邊緣會跟著三角形變鋸齒），改成自己做一個圓潤的水滴形，蓋在 AI 鳥嘴的位置。
    身體上原本的鳥嘴凸起留著（包在新鳥嘴裡面），所以身體不會破洞。"""
    cen, nor = face_info(o)
    mid_z = (eyes["L"][0].z + eyes["R"][0].z) / 2
    beak = [i for i, l in enumerate(labels)
            if l == "orange" and 0.4 < cen[i][2] < mid_z and abs(cen[i][0]) < 0.12 and cen[i][1] < -0.15]
    assert beak, "找不到鳥嘴"
    pts = cen[beak]
    lo, hi = pts.min(0), pts.max(0)
    c = Vector(((lo[0] + hi[0]) / 2, lo[1] + (hi[1] - lo[1]) * 0.35, (lo[2] + hi[2]) / 2))
    rx = max((hi[0] - lo[0]) / 2 * 1.15, 0.035)
    rz = max((hi[2] - lo[2]) / 2 * 1.15, 0.05)
    ry = max((hi[1] - lo[1]) / 2 * 1.3, 0.04)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=1.0)
    for v in bm.verts:
        x, y, z = v.co
        taper = 1.0 + 0.55 * min(z, 0.0)          # 下半部收窄 → 水滴形，尖端朝下
        v.co = Vector((x * rx * taper, y * ry * taper, z * rz))
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Matrix.Rotation(math.radians(-18), 3, "X"))
    bmesh.ops.translate(bm, vec=c, verts=bm.verts)
    me = bpy.data.meshes.new("face_mouth")
    bm.to_mesh(me)
    bm.free()
    for i in beak:
        labels[i] = "orange"
    log(4, f"鳥嘴：水滴形，中心 {tuple(round(float(v), 3) for v in c)}、半徑 x {rx:.3f} y {ry:.3f} z {rz:.3f}"
           f"（AI 鳥嘴 {len(beak)} 個面留在身體裡）")
    return me, c


# ---------- 5. 翅膀 ----------
def mark_wings(o, labels, island=25):
    """側面朝外的羽毛＝翅膀，換深一階的顏色；AI 畫的模糊斑點一起蓋掉（之後補乾淨的圓斑）。"""
    cen, nor = face_info(o)
    for i, l in enumerate(labels):
        if l in ("feather", "patch") and abs(nor[i][0]) > 0.55 and 0.12 < cen[i][2] < 0.62 and cen[i][1] > -0.2:
            labels[i] = "wing"
    labels[:] = ["feather" if l == "patch" else l for l in labels]
    clean_islands(o, labels, min_faces=island)
    wings = {}
    for side, sign in (("L", 1), ("R", -1)):
        idx = [i for i, l in enumerate(labels) if l == "wing" and np.sign(cen[i][0]) == sign]
        wings[side] = (Vector(cen[idx].mean(0)), Vector(nor[idx].mean(0)).normalized(), len(idx))
        log(5, f"{side} 翅膀：{len(idx)} 個面，中心 {tuple(round(float(v), 3) for v in cen[idx].mean(0))}")
    return wings


def outline_wings(o, labels, rings=1):
    """翅膀和身體交界畫一圈深色描邊（在密網格上，烘進貼圖後是平滑的細線），看得出翅膀是分開的。"""
    nbrs = face_neighbors(o.data)
    cur = {i for i, l in enumerate(labels)
           if l == "wing" and any(labels[j] == "feather" for j in nbrs[i])}
    edge = set(cur)
    for _ in range(rings - 1):
        cur = {j for i in cur for j in nbrs[i] if labels[j] == "wing" and j not in edge}
        edge |= cur
    for i in edge:
        labels[i] = "wing_edge"
    log(5, f"翅膀描邊：{len(edge)} 個面")


def paint_disc(o, labels, center, n, rx, ry, key, only):
    """在密網格上把一塊橢圓範圍的面塗成 key（臉頰、翅膀斑點）；烘進貼圖後邊緣是平滑的圓。"""
    right, up = frame(n)
    cen, nor = face_info(o)
    d = cen - np.array(center)
    u, v, w = d @ np.array(right), d @ np.array(up), d @ np.array(n)
    mask = ((u / rx) ** 2 + (v / ry) ** 2 <= 1.0) & (np.abs(w) < max(rx, ry)) & (nor @ np.array(n) > 0.3)
    cnt = 0
    for i in np.nonzero(mask)[0]:
        if labels[i] in only:
            labels[i] = key
            cnt += 1
    return cnt


def paint_cheeks(o, labels, surf, eyes):
    """參考圖的粉紅臉頰：AI 畫的先清掉，重新畫在眼睛外下方。"""
    labels[:] = ["cream" if l == "cheek" else l for l in labels]
    cnt = 0
    for side, (c, n, r, _) in eyes.items():
        outward = 1 if side == "L" else -1
        right, up = frame(n)
        cc = surf.project(c + up * (-r * 0.95) + right * (outward * r * 0.75), n, 0.0)
        cnt += paint_disc(o, labels, cc, n, r * 0.32, r * 0.22, "cheek", ("cream", "feather"))
    log(6, f"臉頰：{cnt} 個面")


def paint_spots(o, labels, surf, wings):
    cnt = 0
    for side, (c, n, _) in wings.items():
        right, up = frame(n)
        back = 1 if right.y > 0 else -1          # 「往後」一律是 +Y，兩邊的斑點才會對稱
        for u, v, r in WING_SPOTS:
            p = surf.project(c + right * (u * back) + up * v, n, 0.0)
            cnt += paint_disc(o, labels, p, n, r, r * 1.2, "patch", ("wing", "wing_edge"))
    log(5, f"翅膀圓斑：{cnt} 個面")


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
    bsdf.inputs["Roughness"].default_value = ROUGHNESS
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


def make_body_material(img):
    mat = bpy.data.materials.new("lolo_body")
    mat.use_nodes = True
    nt = mat.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs["Roughness"].default_value = ROUGHNESS
    bsdf.inputs["Metallic"].default_value = 0.0
    nt.nodes.active = tex                      # 烘焙會寫進「目前選中的圖片節點」
    return mat


def uv_unwrap(sc, o):
    for x in sc.objects:
        x.select_set(False)
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")


def label_field(o, labels, keys, iters=2):
    """每個頂點：周圍面各顏色的比例（再平均幾次），用來烘出平滑的顏色邊界。"""
    me = o.data
    pos = {k: i for i, k in enumerate(keys)}
    F, V, C = len(me.polygons), len(me.vertices), len(keys)
    ls = np.empty(F, np.int32)
    lt = np.empty(F, np.int32)
    me.polygons.foreach_get("loop_start", ls)
    me.polygons.foreach_get("loop_total", lt)
    loop_v = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", loop_v)
    loop_f = np.empty(len(me.loops), np.int32)
    for i in range(F):
        loop_f[ls[i]:ls[i] + lt[i]] = i
    fv = np.zeros((F, C), np.float32)
    fv[np.arange(F), [pos[l] for l in labels]] = 1.0
    cnt_v = np.maximum(np.bincount(loop_v, minlength=V), 1).astype(np.float32)
    for _ in range(iters):
        vv = np.zeros((V, C), np.float32)
        np.add.at(vv, loop_v, fv[loop_f])
        vv /= cnt_v[:, None]
        fv = np.zeros((F, C), np.float32)
        np.add.at(fv, loop_f, vv[loop_v])
        fv /= lt[:, None]
    vv = np.zeros((V, C), np.float32)
    np.add.at(vv, loop_v, fv[loop_f])
    return vv / cnt_v[:, None]


def bake_body_texture(sc, body, dense, labels):
    """顏色在 6 萬面的密網格上分好，烘成一張貼圖貼回低面數的身體（ART 第 4 節：一張 512 貼圖）。
    不直接烘顏色（密網格的小方格會在邊界留下毛邊），而是每次烘 3 種顏色「各佔多少比例」，
    最後每個像素取比例最高的顏色：邊界是平滑的曲線、而且一定是色票裡的顏色。"""
    keys = sorted(set(labels))
    field = label_field(dense, labels, keys)
    dense.data.color_attributes.new("prob", "FLOAT_COLOR", "POINT")
    src = bpy.data.materials.new("bake_src")
    src.use_nodes = True
    nt = src.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    attr = nt.nodes.new("ShaderNodeVertexColor")
    attr.layer_name = "prob"            # 不能叫 "P"：Cycles 內部的「位置」屬性就叫 P
    nt.links.new(attr.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs[0])
    dense.data.materials.clear()
    dense.data.materials.append(src)

    probe = bpy.data.images.new("lolo_probe", TEX_SIZE, TEX_SIZE, float_buffer=True)
    probe.colorspace_settings.name = "Non-Color"
    img = bpy.data.images.new("lolo_body", TEX_SIZE, TEX_SIZE)
    body.data.materials.clear()
    body.data.materials.append(make_body_material(probe))
    uv_unwrap(sc, body)

    sc.render.engine = "CYCLES"
    sc.cycles.samples = 1
    bk = sc.render.bake
    bk.use_selected_to_active = True
    bk.cage_extrusion = 0.03
    bk.max_ray_distance = 0.08
    bk.margin = 4
    for x in sc.objects:
        x.select_set(x in (dense, body))
    bpy.context.view_layer.objects.active = body

    planes = []
    for g in range(0, len(keys), 3):                # 每次烘 3 種顏色的比例（RGB 三個通道）
        col = np.zeros((len(dense.data.vertices), 4), np.float32)
        col[:, 3] = 1.0
        part = field[:, g:g + 3]
        col[:, :part.shape[1]] = part
        dense.data.color_attributes["prob"].data.foreach_set("color", col.ravel())
        dense.data.color_attributes.active_color = dense.data.color_attributes["prob"]
        dense.data.update()
        bpy.ops.object.bake(type="EMIT")
        px = np.empty(TEX_SIZE * TEX_SIZE * 4, np.float32)
        probe.pixels.foreach_get(px)
        log(7, f"  第 {g // 3 + 1} 次烘焙（{', '.join(keys[g:g + 3])}）：頂點最大 {part.max():.2f}、像素最大 {px.reshape(-1, 4)[:, :3].max():.2f}")
        planes.append(px.reshape(-1, 4)[:, :part.shape[1]])
    prob = np.concatenate(planes, axis=1)
    order = np.argsort(-prob, axis=1)
    a, b = order[:, 0], order[:, 1]                 # 比例最高、第二高的顏色
    rows = np.arange(len(prob))
    t = np.clip((prob[rows, a] - prob[rows, b]) / 0.12, 0.0, 1.0)[:, None]
    pal = np.array([hex_rgb(PALETTE[k]) for k in keys], np.float32)   # sRGB 值（8 位元圖存的就是 sRGB）
    rgba = np.ones((TEX_SIZE * TEX_SIZE, 4), np.float32)
    # 交界處大約一個像素寬混合兩種顏色（抗鋸齒），其他地方就是純色票
    rgba[:, :3] = pal[b] + (pal[a] - pal[b]) * (0.5 + 0.5 * t)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = TEX_OUT
    img.file_format = "PNG"
    img.save()
    next(n for n in body.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE").image = img
    bpy.data.images.remove(probe)
    log(7, f"烘焙身體貼圖 {TEX_SIZE} x {TEX_SIZE}（{len(keys)} 種顏色、{len(planes)} 次烘焙）："
           f"{os.path.getsize(TEX_OUT) / 1024:.1f} KB")


def bake_ao(sc, body):
    """環境遮蔽（AO）：被擋住的地方（翅膀下、領圈下、木牌邊、鳥嘴下、腳邊）變暗一點，立體感會出來。
    在 Blender 先算好、疊進身體貼圖：遊戲裡一點效能都不用花（網頁作品是每一幀即時算 SSAO，手機吃不消）。"""
    nt = body.data.materials[0].node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    img = tex.image
    base = np.empty(TEX_SIZE * TEX_SIZE * 4, np.float32)
    img.pixels.foreach_get(base)
    ao_img = bpy.data.images.new("lolo_ao", TEX_SIZE, TEX_SIZE, float_buffer=True)
    ao_img.colorspace_settings.name = "Non-Color"
    node = nt.nodes.new("ShaderNodeTexImage")
    node.image = ao_img
    nt.nodes.active = node
    sc.render.engine = "CYCLES"
    sc.cycles.samples = AO_SAMPLES
    sc.world = sc.world or bpy.data.worlds.new("world")
    sc.world.light_settings.distance = AO_DISTANCE
    bk = sc.render.bake
    bk.use_selected_to_active = False
    bk.margin = 4
    for x in sc.objects:
        x.select_set(x is body)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.bake(type="AO")                  # 其他零件（鳥嘴、木牌、眼睛）也會遮到身體
    ao = np.empty(TEX_SIZE * TEX_SIZE * 4, np.float32)
    ao_img.pixels.foreach_get(ao)
    ao = ao.reshape(TEX_SIZE, TEX_SIZE, 4)[:, :, 0]
    for _ in range(2):                              # 3x3 柔化兩次：去掉取樣雜點
        pad = np.pad(ao, 1, mode="edge")
        ao = (pad[:-2, :-2] + 2 * pad[:-2, 1:-1] + pad[:-2, 2:] + 2 * pad[1:-1, :-2] + 4 * pad[1:-1, 1:-1]
              + 2 * pad[1:-1, 2:] + pad[2:, :-2] + 2 * pad[2:, 1:-1] + pad[2:, 2:]) / 16
    ao = ao.ravel()
    px = base.reshape(-1, 4).copy()
    px[:, :3] = linear_to_srgb(srgb_to_linear(px[:, :3]) * (1 - AO_STRENGTH * (1 - ao))[:, None])
    noao = bpy.data.images.new("lolo_body_noao", TEX_SIZE, TEX_SIZE)
    noao.pixels.foreach_set(base)
    noao.filepath_raw = TEX_NOAO_OUT
    noao.file_format = "PNG"
    noao.save()
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = TEX_OUT
    img.file_format = "PNG"
    img.save()
    nt.nodes.remove(node)
    nt.nodes.active = tex
    bpy.data.images.remove(ao_img)
    log(7, f"烘焙 AO（範圍 {AO_DISTANCE}、{AO_SAMPLES} 樣本、強度 {AO_STRENGTH}）：最暗 {ao.min():.2f}、平均 {ao.mean():.2f}；"
           f"貼圖 {os.path.getsize(TEX_OUT) / 1024:.1f} KB")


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
                export_apply=True, export_texcoords=True, export_normals=True,
                export_vertex_color="MATERIAL", export_materials="EXPORT",
                export_animations=False, export_extras=False, export_cameras=False,
                export_lights=False, export_draco_mesh_compression_enable=False,
                export_image_format="JPEG", export_jpeg_quality=88)   # 有 AO 漸層，PNG 會超過 300 KB
    # 一定要在 lolo_work 場景裡匯出，不然會把使用者原本場景的物件帶進去
    with bpy.context.temp_override(scene=sc, view_layer=sc.view_layers[0]):
        bpy.ops.export_scene.gltf(**{k: v for k, v in want.items() if k in props})


def main():
    sc = fresh_scene()
    src, img = import_src(sc)
    normalize(src)
    weld(src)
    src_labels = classify(src, img)               # 在原本的 AI 模型上讀貼圖顏色（新網格沒有貼圖座標）
    clean_islands(src, src_labels)
    dense, body = rebuild_smooth(sc, src)
    labels = transfer_labels(src, src_labels, dense)     # 顏色分在密網格上：邊界是平滑的曲線
    k = len(labels) / len(src_labels)                     # 密網格的面小很多，零碎色塊的門檻跟著放大
    clean_islands(dense, labels, min_faces=int(20 * k))
    bpy.data.objects.remove(src, do_unlink=True)
    bpy.data.images.remove(img)
    center_on_feet(dense, labels, others=(body,))
    clean_belly(dense, labels)
    smooth_labels(dense, labels, iters=15)
    eyes = find_eyes(dense, labels)
    me_beak, beak_center = make_beak(dense, labels, eyes)
    cen, _ = face_info(dense)                       # AI 眼睛的琥珀色殘留（不是鳥嘴、不是腳）改回臉盤色
    stray = [i for i, l in enumerate(labels)
             if l == "orange" and cen[i][2] > 0.45 and (Vector(cen[i]) - beak_center).length > 0.09]
    for i in stray:
        labels[i] = "cream"
    log(4, f"清掉臉上殘留的橘色：{len(stray)} 個面")
    wings = mark_wings(dense, labels, island=int(25 * k))
    smooth_labels(dense, labels, iters=8)
    outline_wings(dense, labels)
    dsurf = Surface(dense)
    paint_cheeks(dense, labels, dsurf, eyes)
    paint_spots(dense, labels, dsurf, wings)
    labels[:] = ["cream" if l == "pupil" else l for l in labels]

    surface = Surface(body)
    badge = make_badge(dense, labels, surface)
    face_parts = {**make_eyes(surface, eyes), **make_brows(surface, eyes)}
    inset_under_eyes(body, eyes)                    # 眼睛做好之後才壓，貼片的位置不受影響
    smooth_normals_from(body, dense)
    bake_body_texture(sc, body, dense, labels)
    bpy.data.objects.remove(dense, do_unlink=True)

    mat = make_material()
    root = bpy.data.objects.new("lolo", None)
    sc.collection.objects.link(root)
    for p in body.data.polygons:
        p.use_smooth = True
    body.parent = root
    objs = [root, body]

    paint(me_beak, ["orange"] * len(me_beak.polygons))
    objs.append(add_object(sc, "face_mouth", me_beak, beak_center, root, mat))
    for name, ((me, cols), origin) in {**face_parts, **badge}.items():
        paint(me, cols)
        objs.append(add_object(sc, name, me, Vector(origin), root, mat, smooth_shade=(name != "acc_loshu")))

    bake_ao(sc, body)                               # 零件都放好了才烘，木牌、鳥嘴的遮蔽才算得進去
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
    # 材質比較：完全霧面（ART 第 3 節原本的寫法）
    bsdfs = [next(n for n in bpy.data.materials[m].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
             for m in ("lolo", "lolo_body")]
    for b in bsdfs:
        b.inputs["Roughness"].default_value = 1.0
    shoot("front-matte", body_c, (0, -1, 0.15), 1.3, 640)
    shoot("three_quarter-matte", body_c, (0.7, -1, 0.35), 1.3, 640)
    for b in bsdfs:
        b.inputs["Roughness"].default_value = ROUGHNESS
    lit({1, 5, 9})                                  # 對角線 1＋5＋9＝15
    shoot("badge-lit", badge_c, (0, -1, 0.1), 0.36, 480)
    shoot("lit-three_quarter", body_c, (0.7, -1, 0.35), 1.3, 640)
    log(9, "預覽圖已輸出到 assets/source/lolo/preview-*.png")

    # ---------- 前後對比：原本｜加 AO｜加 AO＋ACES（ACES 照 three.js r128 的公式） ----------
    lit(set())
    tex = next(n for n in bpy.data.materials["lolo_body"].node_tree.nodes if n.type == "TEX_IMAGE")
    with_ao, no_ao = tex.image, bpy.data.images["lolo_body_noao"]
    fmt = sc.render.image_settings
    fmt.file_format = "OPEN_EXR"
    fmt.color_depth = "32"
    sc.render.film_transparent = True               # 天空另外合成，才不會被套色調
    tmp = os.path.join(REPO, "assets", "source", "lolo", "_tmp_linear.exr")

    def linear_shot(target, d, scale, res):
        """拍一張「線性」的畫面（還沒套任何色調），之後自己套 Standard 或 ACES。"""
        dv = Vector(d).normalized()
        cam.location = target + dv * 4
        cam.rotation_euler = (-dv).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        sc.render.resolution_x = sc.render.resolution_y = res
        sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(tmp, check_existing=False)
        px = np.empty(res * res * 4, np.float32)
        im.pixels.foreach_get(px)
        bpy.data.images.remove(im)
        return px.reshape(res, res, 4)

    sky = srgb_to_linear(hex_rgb("#bfe6ff"))

    def display(px, aces, exposure=1.0, sat=1.0):
        """套色調；天空背景照原色（遊戲裡 scene.background 不經過 tone mapping）。"""
        rgb = px[..., :3]
        if aces:
            rgb = aces_r128(rgb, exposure)
            if sat != 1.0:
                lum = (rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
                rgb = np.clip(lum + (rgb - lum) * sat, 0.0, 1.0)
        a = px[..., 3:4]
        out = np.ones_like(px)
        out[..., :3] = linear_to_srgb(rgb * a + sky * (1 - a))
        return out

    for name, d in {"front": (0, -1, 0.15), "three_quarter": (0.7, -1, 0.35)}.items():
        tex.image = no_ao
        a = linear_shot(body_c, d, 1.3, 560)
        tex.image = with_ao
        b = linear_shot(body_c, d, 1.3, 560)
        sheet = np.concatenate([display(a, False), display(b, False), display(b, True),
                                display(b, True, *ACES_TUNED)], axis=1)
        h, w = sheet.shape[:2]
        im = bpy.data.images.new(f"compare-{name}", w, h)
        im.pixels.foreach_set(sheet.astype(np.float32).ravel())
        im.filepath_raw = os.path.join(REPO, "assets", "source", "lolo", f"compare-{name}.png")
        im.file_format = "PNG"
        im.save()
    os.remove(tmp)
    sc.render.film_transparent = False
    fmt.file_format = "PNG"
    fmt.color_depth = "8"
    log(9, "對比圖：assets/source/lolo/compare-{front,three_quarter}.png（原本｜加 AO｜加 AO＋ACES｜加 AO＋ACES 微調）")


if __name__ == "__main__":
    main()
