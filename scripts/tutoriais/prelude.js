/* Gravador dos tutoriais (ver scripts/tutoriais/README.md). Não é código do site. */
async (page) => {
  // Pasta absoluta do projeto (o código roda dentro do Playwright MCP, sem acesso a __dirname).
  const OUT = 'c:/Users/Usuario/Desktop/Alan/Domu/DomuSales/.playwright-mcp/rec/out';
  const b = page.context().browser();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const FR = OUT + '/__NAME__';
  await ctx.addInitScript(() => {
    const ss = (k, v) => {
      try {
        if (v === undefined) return sessionStorage.getItem(k);
        sessionStorage.setItem(k, v);
      } catch (e) {}
    };
    const boot = () => {
      if (document.getElementById('__rec_cursor')) return;
      const st = document.createElement('style');
      st.textContent = `#__rec_cursor{position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483646;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
      #__rec_ring{position:fixed;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:3px solid #0560F0;z-index:2147483646;pointer-events:none;opacity:0}
      #__rec_ring.on{animation:__rp .5s ease-out}
      @keyframes __rp{0%{opacity:.9;transform:scale(.4)}100%{opacity:0;transform:scale(1.6)}}
      #__rec_cap{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);width:max-content;max-width:900px;z-index:2147483645;pointer-events:none;background:rgba(11,12,16,.93);color:#fff;font:600 21px/1.35 Inter,system-ui,sans-serif;padding:14px 26px;border-radius:10px;box-shadow:0 12px 32px -8px rgba(0,0,0,.45);text-align:center;transition:opacity .25s}
      #__rec_cap b{color:#7FB0FF}
      nextjs-portal{display:none!important}
      .border-amber-200.bg-amber-50.text-center.text-xs{display:none!important}
      #__rec_title{position:fixed;inset:0;z-index:2147483647;background:#0B0C10;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;transition:opacity .5s;padding:40px}
      #__rec_title h1{font-size:56px;font-weight:800;letter-spacing:-.02em;margin:0;text-align:center;max-width:1050px;line-height:1.1}
      #__rec_title p{font-size:25px;color:#A9B4C8;margin:20px 0 0;text-align:center;max-width:950px;line-height:1.4}
      #__rec_title ul{margin:28px 0 0;padding:0;list-style:none;font-size:25px;line-height:1.5;color:#E6EBF5;max-width:950px}
      #__rec_title li{margin:10px 0;padding-left:34px;position:relative}
      #__rec_title li:before{content:'';position:absolute;left:0;top:14px;width:14px;height:14px;border-radius:3px;background:#0560F0}
      #__rec_title .k{font-size:15px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#4D8DFF;margin-bottom:22px}`;
      document.documentElement.appendChild(st);
      const c = document.createElement('div');
      c.id = '__rec_cursor';
      c.innerHTML =
        '<svg viewBox="0 0 24 24" width="26" height="26"><path d="M4 2l16 9.5-7 1.5-3.5 6.5z" fill="#fff" stroke="#0B0C10" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      const r = document.createElement('div');
      r.id = '__rec_ring';
      const cap = document.createElement('div');
      cap.id = '__rec_cap';
      cap.style.opacity = '0';
      document.documentElement.append(c, r, cap);
      const pos = JSON.parse(ss('__rec_pos') || '[640,400]');
      const place = (x, y) => {
        c.style.transform = `translate(${x - 4}px,${y - 2}px)`;
        r.style.left = x + 'px';
        r.style.top = y + 'px';
      };
      place(pos[0], pos[1]);
      addEventListener(
        'mousemove',
        (e) => {
          place(e.clientX, e.clientY);
          ss('__rec_pos', JSON.stringify([e.clientX, e.clientY]));
        },
        true,
      );
      addEventListener(
        'mousedown',
        () => {
          r.classList.remove('on');
          void r.offsetWidth;
          r.classList.add('on');
        },
        true,
      );
      window.__cap = (t) => {
        ss('__rec_capt', t || '');
        cap.innerHTML = t || '';
        cap.style.opacity = t ? '1' : '0';
      };
      const saved = ss('__rec_capt');
      if (saved) window.__cap(saved);
      window.__title = (k, t, s, list) => {
        let el = document.getElementById('__rec_title');
        if (!el) {
          el = document.createElement('div');
          el.id = '__rec_title';
          document.documentElement.appendChild(el);
        }
        el.innerHTML = `<div class="k">${k}</div><h1>${t}</h1>${s ? `<p>${s}</p>` : ''}${list && list.length ? `<ul>${list.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}`;
        el.style.opacity = '1';
      };
      window.__untitle = () => {
        const el = document.getElementById('__rec_title');
        if (el) {
          el.style.opacity = '0';
          setTimeout(() => el.remove(), 600);
        }
      };
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  });
  const p = await ctx.newPage();
  let rec = true;
  let startMs = null;
  let posterMs = null;
  const t0 = Date.now();
  const loop = (async () => {
    while (rec) {
      const t = Date.now() - t0;
      try {
        await p.screenshot({ path: `${FR}/${String(t).padStart(7, '0')}.jpg`, type: 'jpeg', quality: 82 });
      } catch {
        await p.waitForTimeout(50);
      }
    }
  })();
  const h = {
    wait: (ms) => p.waitForTimeout(ms),
    cap: async (t, ms = 0) => {
      await p.evaluate((t) => window.__cap && window.__cap(t), t);
      if (ms) await p.waitForTimeout(ms);
    },
    title: async (k, t, s, ms = 2800, list) => {
      if (startMs === null) {
        startMs = Date.now() - t0 + 120;
        posterMs = startMs + 700;
      }
      await p.evaluate(([k, t, s, list]) => window.__title(k, t, s, list), [k, t, s, list || null]);
      await p.waitForTimeout(ms);
    },
    untitle: async () => {
      await p.evaluate(() => window.__untitle && window.__untitle());
      await p.waitForTimeout(600);
    },
    go: async (url) => {
      await p.goto('http://localhost:3001' + url, { waitUntil: 'networkidle' });
      await p.waitForTimeout(500);
    },
    move: async (loc) => {
      await loc.scrollIntoViewIfNeeded();
      await p.waitForTimeout(200);
      const bx = await loc.boundingBox();
      if (!bx) return;
      await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2, { steps: 28 });
      await p.waitForTimeout(250);
    },
    click: async (loc) => {
      await h.move(loc);
      await loc.click();
      await p.waitForTimeout(550);
    },
    type: async (loc, text) => {
      await h.click(loc);
      await loc.pressSequentially(text, { delay: 65 });
      await p.waitForTimeout(400);
    },
    scroll: async (dy, steps = 14) => {
      for (let i = 0; i < steps; i++) {
        await p.mouse.wheel(0, dy / steps);
        await p.waitForTimeout(40);
      }
      await p.waitForTimeout(450);
    },
    done: async () => {
      await h.cap('');
      await p.waitForTimeout(800);
      rec = false;
      await loop;
      await ctx.close();
      return JSON.stringify({ dir: FR, start: startMs ?? 0, poster: posterMs ?? 1500 });
    },
  };
  try {
    // __STEPS__
  } catch (e) {
    rec = false;
    try {
      await ctx.close();
    } catch {}
    throw e;
  }
};
