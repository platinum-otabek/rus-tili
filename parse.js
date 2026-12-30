// Dars matnini o‘qish. Belgilar: @t sarlavha, @i maqsad, @h bo‘lim, @x qo‘shimcha bo‘lim,
// @v lug‘at, @d dialog, @q test, @f so‘z qo‘yish, @w yozish. "ru = uz".
var L = {};
function D(n, src) {
  const s = src.replace(/"([^"\n]*)"/g, '“$1”').replace(/([oOgG])'/g, '$1‘').replace(/'/g, '’');
  const l = {n, th: [], v: [], d: [], q: [], f: [], w: []};
  const two = x => { const i = x.indexOf(' = '); return [x.slice(0, i).trim(), x.slice(i + 3).trim()]; };
  let k = '';
  for (const line of s.split('\n')) {
    const m = line.match(/^@(\w)\s*(.*)/);
    if (m) {
      k = m[1];
      if (k === 't') [l.uz, l.ru, l.topic] = m[2].split(' | ');
      else if (k === 'i') l.goal = m[2];
      else if (k === 'h' || k === 'x') { l.th.push({t: 'h', x: k === 'x', s: m[2]}); k = 'h'; }
      else if (k === 'd') l.dt = m[2];
      continue;
    }
    if (!line.trim()) continue;
    if (k === 'h') {
      const last = l.th[l.th.length - 1];
      if (line[0] === '|') {
        const r = line.slice(1).split('|').map(c => c.trim());
        if (last.t === 'tb') last.r.push(r); else l.th.push({t: 'tb', r: [r]});
      } else if (line.startsWith('- ')) {
        if (last.t === 'ul') last.r.push(line.slice(2)); else l.th.push({t: 'ul', r: [line.slice(2)]});
      } else if (line.startsWith('! ')) l.th.push({t: 'note', s: line.slice(2)});
      else if (line.startsWith('? ')) l.th.push({t: 'err', s: line.slice(2)});
      else l.th.push({t: 'p', s: line});
    } else if (k === 'v') l.v.push(two(line));
    else if (k === 'd') { const [ru, uz] = two(line), i = ru.indexOf(': '); l.d.push({who: ru.slice(0, i), ru: ru.slice(i + 2), uz}); }
    else if (k === 'q') { const [a, why] = line.split(' // '), p = a.split(' ; '); l.q.push({t: 'q', ask: p[0].trim(), o: p.slice(1).map(x => x.trim()), why}); }
    else if (k === 'f' || k === 'w') {
      const [ru, uz] = two(line), b = ru.match(/\[([^\]]+)\]/);
      const o = b[1].split(k === 'f' ? '/' : '|');
      l[k].push({t: k, a: ru.slice(0, b.index), z: ru.slice(b.index + b[0].length), o, uz});
    }
  }
  L[n] = l;
}
