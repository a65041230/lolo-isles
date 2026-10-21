// ───────────── App：切換場景、獎勵、每日任務、家長專區 ─────────────
const SCENES = { hub: Hub, code: Code, memory: Memory, pattern: Pattern, gonogo: GoNoGo, shadow: Shadow, build: BlockGame, scale: ScaleGame };
const READY = GAMES.filter((g) => g.ready).map((g) => g.id);
// 今日任務：每天從可以玩的遊戲裡挑 3 個（每局 2～4 分鐘，預設每天 20 分鐘玩得完）。
// 依日期＋孩子固定，同一天重新整理不會變；第一次用到才挑（讀存檔時 READY 還沒建好）
const DAILY_N = 3;
function dailyMission() {
  const d = Save.d.daily;
  if (!d.picks || !d.picks.length) {
    let h = 2166136261;
    for (const c of d.date + (Save.root.current || '')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    const r = mulberry32(h >>> 0), ids = READY.slice();
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    d.picks = ids.slice(0, DAILY_N);
  }
  return d.picks;
}
