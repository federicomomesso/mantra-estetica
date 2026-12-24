// Scroll continuo: rueda, teclado y enlaces avanzan cuadro a cuadro, aunque el equipo tenga los efectos apagados.
// En celular el dedo ya mueve la página de forma continua: ahí no se toca nada.
export function crearDesliza() {
  let pos = scrollY, meta = pos, puesto = pos, andando = false, viaje = null, antes = 0;
  const tope = () => document.documentElement.scrollHeight - innerHeight;
  const corta = v => Math.min(tope(), Math.max(0, v));
  const sumar = d => { if (!andando) pos = meta = puesto = scrollY; viaje = null; meta = corta(meta + d); andando = true; };
  const cortar = () => { andando = false; viaje = null; pos = meta = puesto = scrollY; };
  const ir = y => {
    cortar();
    const b = corta(y);
    viaje = { a: pos, b, t: 0, dura: Math.min(1700, 650 + Math.abs(b - pos) * .22) };
    andando = true;
  };

  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    sumar(e.deltaY * (e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight * .85 : 1));
  }, { passive: false });

  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    const h = innerHeight * .8, enControl = e.target.closest && e.target.closest('a,button,input,textarea,select');
    if (e.key === 'Home') { e.preventDefault(); ir(0); return; }
    if (e.key === 'End') { e.preventDefault(); ir(tope()); return; }
    let d = { ArrowDown: 110, ArrowUp: -110, PageDown: h, PageUp: -h }[e.key];
    if (e.key === ' ' && !enControl) d = e.shiftKey ? -h : h;
    if (d) { e.preventDefault(); sumar(d); }
  });

  addEventListener('touchstart', cortar, { passive: true });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const d = document.querySelector(a.hash);
    if (!d) return;
    e.preventDefault();
    history.pushState(null, '', a.hash);
    d.tabIndex = -1;
    d.focus({ preventScroll: true });
    ir(d.getBoundingClientRect().top + scrollY);
  });

  return {
    ir,
    // se llama una vez por cuadro y devuelve la posición exacta, con decimales
    paso(t) {
      const dt = Math.min(50, t - antes);
      antes = t;
      if (!andando) return pos = scrollY;
      if (Math.abs(scrollY - puesto) > 3) { cortar(); return pos; } // arrastraron la barra
      if (viaje) {
        viaje.t += dt;
        const k = Math.min(1, viaje.t / viaje.dura);
        const s = k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
        pos = meta = viaje.a + (viaje.b - viaje.a) * s;
        if (k === 1) { andando = false; viaje = null; }
      } else {
        pos += (meta - pos) * (1 - Math.exp(-dt / 130));
        if (Math.abs(meta - pos) < .3) { pos = meta; andando = false; }
      }
      scrollTo(0, pos);
      puesto = scrollY;
      return pos;
    }
  };
}
