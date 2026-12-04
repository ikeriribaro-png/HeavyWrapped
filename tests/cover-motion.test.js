const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('la portada sincroniza barras y contador y se pausa sin movimiento', () => {
  const count = {textContent:'104'};
  const bars = Array.from({length:12}, () => ({scale:1, style:{setProperty(key, value){this.bar.scale=Number(value)}}}));
  for (const bar of bars) bar.style.bar=bar;
  const card={querySelector:()=>count,querySelectorAll:()=>bars};
  const media={matches:false,addEventListener(_, fn){this.change=fn}};
  const document={hidden:false,querySelector:()=>card,addEventListener(_, fn){this.change=fn}};
  const callbacks=new Map();
  let id=0, inView;
  class IntersectionObserver {constructor(callback){inView=callback} observe(){}}
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../cover-motion.js'),'utf8'),{
    document,window:{matchMedia:()=>media,IntersectionObserver},IntersectionObserver,
    requestAnimationFrame:fn=>{callbacks.set(++id,fn);return id},
    cancelAnimationFrame:key=>callbacks.delete(key),
  });
  const tick=time=>{const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);fn(time)};
  assert.equal(callbacks.size,0);
  inView([{isIntersecting:true}]);tick(0);tick(1150);
  assert.equal(count.textContent,'124');
  assert.ok(bars.every(bar=>bar.scale>1));
  assert.ok(new Set(bars.map(bar=>bar.scale)).size>1);
  tick(3450);
  assert.equal(count.textContent,'84');
  assert.ok(bars.every(bar=>bar.scale<1));
  inView([{isIntersecting:false}]);
  assert.equal(callbacks.size,0);
  inView([{isIntersecting:true}]);tick(9000);
  assert.equal(count.textContent,'84');
  document.hidden=true;document.change();
  assert.equal(callbacks.size,0);
  media.matches=true;media.change();
  assert.equal(count.textContent,'104');
  assert.ok(bars.every(bar=>bar.scale===1));
});
