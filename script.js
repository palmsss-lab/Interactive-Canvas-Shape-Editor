/**
 * Interactive Canvas Shape Editor
 * Allows users to add, select, move, resize, and delete circles on an HTML5 canvas.
 *
 * Controls:
 *   Click empty area  – add a circle
 *   Click circle      – select it
 *   Drag circle       – move it
 *   Scroll on circle  – resize it
 *   Backspace key     – remove selected circle
 */

(function () {
  "use strict";

  /* ── Constants ──────────────────────────────────────────────── */
  const DEFAULT_RADIUS = 20;
  const MIN_RADIUS     = 5;
  const SCROLL_STEP    = 3;   // pixels per wheel notch

  /* ── State ──────────────────────────────────────────────────── */
  const circles = [];         // { x, y, r, selected }
  let selectedIndex = -1;     // index of the currently selected circle

  // Drag tracking
  let isDragging   = false;
  let dragOffsetX  = 0;
  let dragOffsetY  = 0;

  /* ── DOM references ─────────────────────────────────────────── */
  const canvas    = document.getElementById("shapeCanvas");
  const ctx       = canvas.getContext("2d");
  const statusBar = document.getElementById("statusBar");

  /* ══════════════════════════════════════════════════════════════
     DRAWING
  ══════════════════════════════════════════════════════════════ */

  /** Clears the canvas and redraws every circle. */
  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    circles.forEach(function (circle) {
      ctx.beginPath();
      ctx.arc(circle.x, circle.y, circle.r, 0, Math.PI * 2);

      // Fill: red when selected, blue otherwise
      ctx.fillStyle = circle.selected ? "#e53e3e" : "#3182ce";
      ctx.fill();

      // Outline ring to emphasise selection
      if (circle.selected) {
        ctx.strokeStyle = "#742a2a";
        ctx.lineWidth   = 3;
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#1a365d";
        ctx.lineWidth   = 1.5;
        ctx.stroke();
      }
    });
  }

  /* ══════════════════════════════════════════════════════════════
     HIT TESTING
  ══════════════════════════════════════════════════════════════ */

  /**
   * Returns the index of the topmost circle that contains (px, py),
   * or -1 if none. Iterates in reverse so the most recently drawn
   * (visually on top) circle wins.
   */
  function hitTest(px, py) {
    for (let i = circles.length - 1; i >= 0; i--) {
      const c  = circles[i];
      const dx = px - c.x;
      const dy = py - c.y;
      if (dx * dx + dy * dy <= c.r * c.r) {
        return i;
      }
    }
    return -1;
  }

  /* ══════════════════════════════════════════════════════════════
     SELECTION HELPERS
  ══════════════════════════════════════════════════════════════ */

  /** Deselects every circle and resets selectedIndex. */
  function clearSelection() {
    circles.forEach(function (c) { c.selected = false; });
    selectedIndex = -1;
  }

  /** Selects the circle at the given index. */
  function selectCircle(index) {
    clearSelection();
    circles[index].selected = true;
    selectedIndex = index;
  }

  /* ══════════════════════════════════════════════════════════════
     STATUS BAR HELPER
  ══════════════════════════════════════════════════════════════ */

  function setStatus(message) {
    statusBar.textContent = message;
  }

  /* ══════════════════════════════════════════════════════════════
     EVENT HANDLERS (all attached unobtrusively below)
  ══════════════════════════════════════════════════════════════ */

  /* ── mousedown ──────────────────────────────────────────────── */
  canvas.addEventListener("mousedown", function (event) {
    // Get canvas-relative coordinates
    const rect = canvas.getBoundingClientRect();
    const mx   = event.clientX - rect.left;
    const my   = event.clientY - rect.top;

    const hit = hitTest(mx, my);

    if (hit !== -1) {
      // Clicked on an existing circle → select and prepare drag
      selectCircle(hit);
      isDragging  = true;
      dragOffsetX = mx - circles[hit].x;
      dragOffsetY = my - circles[hit].y;
      canvas.style.cursor = "grab";
      setStatus("Circle selected. Drag to move, scroll to resize, or press Delete.");
    } else {
      // Clicked on empty space → add new circle
      clearSelection();
      const newCircle = { x: mx, y: my, r: DEFAULT_RADIUS, selected: false };
      circles.push(newCircle);
      setStatus("Circle added at (" + Math.round(mx) + ", " + Math.round(my) + ").");
    }

    redraw();
  });

  /* ── mousemove ──────────────────────────────────────────────── */
  canvas.addEventListener("mousemove", function (event) {
    if (!isDragging || selectedIndex === -1) return;

    const rect = canvas.getBoundingClientRect();
    const mx   = event.clientX - rect.left;
    const my   = event.clientY - rect.top;

    // Move the selected circle, keeping it within canvas bounds
    const c   = circles[selectedIndex];
    c.x = Math.max(c.r, Math.min(canvas.width  - c.r, mx - dragOffsetX));
    c.y = Math.max(c.r, Math.min(canvas.height - c.r, my - dragOffsetY));

    redraw();
    setStatus("Moving circle… (" + Math.round(c.x) + ", " + Math.round(c.y) + ")");
  });

  /* ── mouseup ────────────────────────────────────────────────── */
  canvas.addEventListener("mouseup", function () {
    if (isDragging) {
      isDragging = false;
      canvas.style.cursor = "crosshair";
      if (selectedIndex !== -1) {
        const c = circles[selectedIndex];
        setStatus("Circle placed at (" + Math.round(c.x) + ", " + Math.round(c.y) + ").");
      }
    }
  });

  /* Also end drag if mouse leaves the canvas */
  canvas.addEventListener("mouseleave", function () {
    if (isDragging) {
      isDragging = false;
      canvas.style.cursor = "crosshair";
    }
  });

  /* ── wheel (resize) ─────────────────────────────────────────── */
  canvas.addEventListener("wheel", function (event) {
    // Only resize when a circle is selected
    if (selectedIndex === -1) return;

    event.preventDefault(); // prevent page scroll

    const c = circles[selectedIndex];

    if (event.deltaY < 0) {
      // Scroll up → grow
      c.r += SCROLL_STEP;
    } else {
      // Scroll down → shrink (enforce minimum)
      c.r = Math.max(MIN_RADIUS, c.r - SCROLL_STEP);
    }

    // Keep circle inside canvas after resize
    c.x = Math.max(c.r, Math.min(canvas.width  - c.r, c.x));
    c.y = Math.max(c.r, Math.min(canvas.height - c.r, c.y));

    redraw();
    setStatus("Radius: " + c.r + "px");
  }, { passive: false }); // passive:false needed to call preventDefault

  /* ── keydown (delete) ───────────────────────────────────────── */
  document.addEventListener("keydown", function (event) {
    if (event.key === "Backspace" && selectedIndex !== -1) {
      circles.splice(selectedIndex, 1);
      selectedIndex = -1;
      redraw();
      setStatus("Circle deleted. " + circles.length + " circle(s) remaining.");
    }
  });

  /* ══════════════════════════════════════════════════════════════
     INIT
  ══════════════════════════════════════════════════════════════ */
  redraw();
  setStatus("Click on the canvas to add a circle.");

})(); // end IIFE
