import React, { useEffect, useRef } from "react";
export default function Flow({ paused }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      c = el.getContext("2d"),
      tau = Math.PI * 2;
    let timer,
      t = 0,
      x = 0,
      y = 0,
      mx = 0,
      my = 0,
      last = 0;
    function move(e) {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
    }
    function draw(ms) {
      if (!paused) timer = requestAnimationFrame(draw);
      if (ms - last < 33 && ms > 0) return;
      t += Math.min(50, ms - last) * 0.00038;
      last = ms;
      x += (mx - x) * 0.05;
      y += (my - y) * 0.05;
      const d = Math.min(2, devicePixelRatio),
        w = el.clientWidth,
        h = el.clientHeight;
      if (!w) return;
      if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
        el.width = w * d;
        el.height = h * d;
      }
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      const u = Math.min(w, h) / 600;
      c.translate(w * 0.5, h * 0.5);
      c.scale(u, u);
      c.rotate(-0.32 + 0.09 * Math.sin(t * 0.8) + x * 0.24);
      // Parallel transport of an elliptical section along a cyclic, three-lobed path.
      let strips = [],
        previous = [];
      for (let i = 0; i <= 360; i++) {
        const a = (i * tau) / 360,
          A = a + t * 0.24;
        const R = 174 + 51 * Math.sin(3 * a + t * 0.35),
          z = 84 * Math.cos(a * 3 + t * 0.35);
        const X = R * Math.cos(A),
          Y = R * Math.sin(A) * 0.9 + z * (0.59 + y * 0.29);
        const twist = 2 * a + t * 0.65 + 0.5 * Math.sin(3 * a - t);
        const pts = [];
        for (let j = 0; j <= 76; j++) {
          let f = j / 76,
            b = (f - 0.5) * 2,
            p = 77 * b,
            q = 19 * Math.sin(b * 3.1 + t);
          const r = p * Math.cos(twist) - q * Math.sin(twist),
            v = p * Math.sin(twist) + q * Math.cos(twist);
          pts.push([
            X + r * Math.cos(A) + v * 0.38,
            Y + r * Math.sin(A) + v * 0.84,
            z + v,
          ]);
        }
        if (i) strips.push({ pts, previous, a, z: z + Math.sin(A) * 18 });
        previous = pts;
      }
      strips.sort((a, b) => a.z - b.z);
      c.lineCap = "round";
      for (const { pts, previous, a, z } of strips) {
        const l = 0.5 + 0.5 * Math.cos(3 * a + t * 0.35 - 1.8);
        for (let j = 0; j < pts.length; j++) {
          const f = j / 76,
            p = pts[j],
            q = previous[j];
          const shine = 0.5 + 0.5 * Math.sin(a * 4 + t + f * 3.7);
          const light =
            28 + 23 * l + 26 * shine + 10 * f + 3 * Math.sin(j * 0.79);
          c.beginPath();
          c.moveTo(q[0], q[1]);
          c.lineTo(p[0] + 0.14 * (p[0] - q[0]), p[1] + 0.14 * (p[1] - q[1]));
          c.strokeStyle =
            "hsla(" +
            (241 - 33 * shine - 10 * l) +
            ",94%," +
            light +
            "%," +
            (0.64 + 0.25 * l) +
            ")";
          c.lineWidth = j % 7 === 0 ? 2.1 : 1.23;
          c.stroke();
        }
      }
      for (let i = 0; i < 1050; i++) {
        const a = i * 2.39996 + t * 0.2,
          R = 183 + (i % 131) * 0.94 + 33 * Math.sin(a * 3 - t);
        c.fillStyle = "rgba(35,93,229," + (0.09 + (i % 11) * 0.027) + ")";
        c.beginPath();
        c.arc(
          R * Math.cos(a),
          R * Math.sin(a) * 0.91,
          0.45 + (i % 7) * 0.09,
          0,
          tau,
        );
        c.fill();
      }
    }
    draw(0);
    window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(timer);
      window.removeEventListener("pointermove", move);
    };
  }, [paused]);
  return <canvas ref={ref} aria-hidden="true" />;
}
