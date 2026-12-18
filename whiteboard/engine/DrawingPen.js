/**
 * Animated minimalist felt-tip marker/pen nib tracking active write-on strokes.
 * Renders cleanly with soft paper shadow and keeps proportional size during camera zoom.
 */
export class DrawingPen {
  draw(ctx, opts = {}) {
    const {
      x = 0,
      y = 0,
      color = "#181818",
      presence = 1,
      liftHeight = 0,
      zoom = 1,
      writing = true,
      showHand = true,
    } = opts;

    if (presence <= 0.02) return;

    // Physical contact -> draw -> lift -> off-screen exit depth cues (zero jitter)
    const liftPx = writing ? 0 : Math.max(12, liftHeight || (1 - presence) * 32);
    const penScale = 1.0 / Math.max(0.85, Math.sqrt(zoom));

    ctx.save();
    ctx.globalAlpha *= presence;
    ctx.translate(x, y - liftPx);
    ctx.scale(penScale, penScale);

    // Tight paper shadow during contact; softer shadow when lifted
    const shDx = writing ? 7 : 18 + liftPx * 0.35;
    const shDy = writing ? 10 : 20 + liftPx * 0.45;
    const shAlpha = writing ? 0.14 : 0.07;
    ctx.save();
    ctx.translate(shDx, shDy);
    ctx.rotate(0.62);
    ctx.fillStyle = `rgba(24, 20, 14, ${shAlpha})`;
    ctx.beginPath();
    ctx.ellipse(4, -56, 9, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Rotate natural right-handed ~35-deg tilt so barrel/hand point safely UP-RIGHT away from text
    ctx.rotate(writing ? 0.62 : 0.56);

    // Tapered marker nib touching (0, 0)
    ctx.fillStyle = color;
    ctx.strokeStyle = "#181818";
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5.5, -18);
    ctx.lineTo(5.5, -18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brushed amber grip collar
    ctx.fillStyle = "#F4B446";
    ctx.beginPath();
    ctx.roundRect(-8.5, -36, 17, 19, 3);
    ctx.fill();
    ctx.stroke();

    // Matte marker barrel body
    ctx.fillStyle = "#262628";
    ctx.beginPath();
    ctx.roundRect(-10, -148, 20, 114, [6, 6, 3, 3]);
    ctx.fill();
    ctx.stroke();

    // Color-coded ink ring near top cap
    ctx.fillStyle = color === "#181818" || color === "#1A1A1A" ? "#F6F2E4" : color;
    ctx.fillRect(-9, -138, 18, 13);
    ctx.strokeRect(-9, -138, 18, 13);

    // Crisp subtle barrel highlight streak
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-4.5, -44);
    ctx.lineTo(-4.5, -128);
    ctx.stroke();

    // Minimalist pure-2D sketched hand grip extending smoothly along top-right shaft (never covers left/bottom)
    if (showHand) {
      ctx.fillStyle = "#F6F2E4";
      ctx.strokeStyle = "#181818";
      ctx.lineWidth = 2.6;

      // Soft rounded hand & wrist silhouette tapering gently toward top-right edge
      ctx.beginPath();
      ctx.moveTo(8, -118);
      ctx.quadraticCurveTo(30, -132, 34, -172);
      ctx.quadraticCurveTo(34, -196, 18, -198);
      ctx.quadraticCurveTo(6, -198, -2, -162);
      ctx.quadraticCurveTo(-8, -142, -6, -136);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Index finger wrapping left side of collar cleanly
      ctx.beginPath();
      ctx.roundRect(-14, -64, 15, 32, 7);
      ctx.fill();
      ctx.stroke();

      // Thumb & middle finger curling across barrel
      ctx.beginPath();
      ctx.roundRect(-3, -86, 22, 16, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-1, -68, 20, 15, 7);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}
