/** The landscape stage. When the browser is stuck in portrait the whole stage is turned 90 degrees, so holding the phone sideways still works. */
export const Stage = {
  el: null as unknown as HTMLElement, rotated: false, w: 1, h: 1, onResize: (() => 0) as () => void,
  init(el: HTMLElement) { this.el = el; const f = () => this.fit(); addEventListener('resize', f); addEventListener('orientationchange', () => setTimeout(f, 200)); (window as any).visualViewport?.addEventListener('resize', f); this.fit(); },
  fit() {
    const W = innerWidth, H = innerHeight; this.rotated = H > W * 1.05 && matchMedia('(pointer: coarse)').matches || (H > W * 1.05 && W < 700); this.w = this.rotated ? H : W; this.h = this.rotated ? W : H; const s = this.el.style; s.width = this.w + 'px'; s.height = this.h + 'px'; s.transform = this.rotated ? `translateX(${W}px) rotate(90deg)` : 'none';
    document.documentElement.classList.toggle('turned', this.rotated); document.documentElement.style.fontSize = Math.min(24, Math.max(11.5, Math.min(this.h / 22, this.w / 40))).toFixed(2) + 'px'; this.onResize();
  },
  /** Client coordinates to stage coordinates. */
  pt(x: number, y: number) { return this.rotated ? { x: y, y: innerWidth - x } : { x, y }; },
  rect(e: Element) { const r = e.getBoundingClientRect(); return this.rotated ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height }; },
};
