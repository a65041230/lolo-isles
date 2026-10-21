// ───────────── 建設小島的商店 ─────────────
const Build = {
  open() { this.render(); $('build').hidden = false; Voice.say('用貝殼把小島變漂亮吧！'); },
  render() {
    const owned = Save.d.island.owned, sh = Save.d.shells;
    $('shop').innerHTML = DECOR.map((d) => {
      const own = owned.includes(d.id), poor = !own && sh < d.price;
      return `<button class="item ${own ? 'own' : ''} ${poor ? 'poor' : ''}" data-d="${d.id}" aria-label="${d.name}，${own ? '已經蓋好' : d.price + ' 個貝殼'}"><span class="ic">${d.icon}</span>${d.name}<span class="pr">${own ? '✓ 蓋好了' : '🐚 ' + d.price}</span></button>`;
    }).join('');
    $('shop').querySelectorAll('[data-d]').forEach((b) => b.onclick = () => this.buy(b.dataset.d));
  },
  buy(id) {
    const d = DECOR.find((x) => x.id === id), owned = Save.d.island.owned;
    if (owned.includes(id)) { Sound.play('click'); return; }
    if (id === 'hat' && !(Save.kid() || {}).buddy) { toast('先選一個動物夥伴喔'); return; }
    if (Save.d.shells < d.price) { Sound.play('oops'); toast(`還差 ${d.price - Save.d.shells} 個貝殼，去玩遊戲收集吧！`); return; }
    Save.d.shells -= d.price; owned.push(id); Save.put();
    Sound.play('sparkle');
    $('build').hidden = true;
    App.refreshTop();
    toast(`${d.icon} ${d.name}蓋好了！`);
    Voice.say(`${d.name}蓋好了！`, 'decor.' + d.id);
  },
};

