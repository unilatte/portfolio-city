const viewport = document.querySelector('#viewport');
const city = document.querySelector('#city');
const compactCity = matchMedia('(max-width: 1024px), (pointer: coarse)').matches;
// Reduce the backing size of animated layers on high-density touch screens.
const layoutScale = compactCity && CSS.supports('zoom', '0.4') ? 0.4 : 1;
city.style.zoom = layoutScale;
const mapWidth = 6000;
const mapHeight = 4500;
const places = Object.fromEntries(
  [...city.querySelectorAll('[data-place]')].map(sign => [sign.dataset.place, sign])
);

let width = 0, height = 0, fit = 1, maxZoom = 1;
let scale = 1, x = 0, y = 0;
let drag = null;
let pinch = null;
let suppressClick = false;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
function constrain(offset, size, visible) {
  // While exploring, allow every map point to reach the viewport center.
  return clamp(offset, visible / 2 - size, visible / 2);
}

let renderFrame = 0;
function render() {
  x = constrain(x, mapWidth * scale, width);
  y = constrain(y, mapHeight * scale, height);
  if (renderFrame) return;
  renderFrame = requestAnimationFrame(() => {
    renderFrame = 0;
    city.style.transform = `translate(${x / layoutScale}px, ${y / layoutScale}px) scale(${scale / layoutScale})`;
  });
}

function centerOn(mapX, mapY, zoom) {
  scale = clamp(zoom, fit, maxZoom);
  x = width / 2 - mapX * scale;
  y = height / 2 - mapY * scale;
  render();
}

function showOverview() {
  centerOn(mapWidth / 2, mapHeight / 2, fit);
}

function resize() {
  const firstView = width === 0;
  const mapX = width ? (width / 2 - x) / scale : mapWidth * 0.568;
  const mapY = height ? (height / 2 - y) / scale : mapHeight * 0.51;
  const zoomRatio = scale / fit;
  width = viewport.clientWidth;
  height = viewport.clientHeight;
  const widthRatio = width / mapWidth;
  const heightRatio = height / mapHeight;
  fit = Math.min(widthRatio, heightRatio);
  // Show more of the street on narrow screens while keeping the central sign in view.
  const initialZoom = Math.max(widthRatio, heightRatio) * (width < height ? 1.06 : 1.4);
  maxZoom = Math.max(1, initialZoom);
  centerOn(mapX, mapY, firstView ? initialZoom : fit * zoomRatio);
}

function zoomAt(next, px = width / 2, py = height / 2) {
  const zoom = clamp(next, fit, maxZoom);
  if (zoom === fit) {
    if (scale !== fit) showOverview();
    return;
  }
  x = px - (px - x) * (zoom / scale);
  y = py - (py - y) * (zoom / scale);
  scale = zoom;
  render();
}

viewport.addEventListener('wheel', event => {
  event.preventDefault();
  const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
  // Trackpad pinches arrive as wheel events with Ctrl set.
  const sensitivity = event.ctrlKey ? 0.025 : 0.003;
  zoomAt(scale * Math.exp(-event.deltaY * multiplier * sensitivity), event.clientX, event.clientY);
}, { passive: false });

viewport.addEventListener('contextmenu', event => event.preventDefault());

viewport.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch') return;
  if (pinch || drag || (event.button !== 0 && event.button !== 2)) return;
  const zooming = event.button === 2 || (event.pointerType === 'mouse' && event.shiftKey);
  suppressClick = false;
  drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, y, scale, zooming, moved: false };
});

viewport.addEventListener('pointermove', event => {
  if (!drag || event.pointerId !== drag.id) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('dragging');
  }
  if (drag.zooming) {
    zoomAt(drag.scale * Math.exp(-dy * 0.007), drag.startX, drag.startY);
    return;
  }
  x = drag.x + dx;
  y = drag.y + dy;
  render();
});

function endDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  suppressClick = drag.moved;
  drag = null;
  viewport.classList.remove('dragging');
}

window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
viewport.addEventListener('lostpointercapture', endDrag);
viewport.addEventListener('click', event => {
  if (!suppressClick || event.detail === 0) return;
  event.stopPropagation();
  event.preventDefault();
  suppressClick = false;
}, true);

function pinchGeometry(touches) {
  const [a, b] = touches;
  return {
    distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2
  };
}

let pan = null;
function startPan(touch) {
  pan = { startX: touch.clientX, startY: touch.clientY, x, y, moved: false };
}

viewport.addEventListener('touchstart', event => {
  if (event.touches.length === 1) {
    suppressClick = false;
    if (!viewport.classList.contains('painting')) startPan(event.touches[0]);
    return;
  }
  pan = null;
  if (event.touches.length !== 2) return;
  event.preventDefault();
  drag = null;
  suppressClick = true;
  viewport.classList.remove('dragging');
  const start = pinchGeometry(event.touches);
  pinch = {
    distance: start.distance,
    scale,
    mapX: (start.x - x) / scale,
    mapY: (start.y - y) / scale
  };
}, { passive: false });

viewport.addEventListener('touchmove', event => {
  if (pan && event.touches.length === 1) {
    const touch = event.touches[0];
    const dx = touch.clientX - pan.startX;
    const dy = touch.clientY - pan.startY;
    if (!pan.moved && Math.hypot(dx, dy) < 5) return;
    event.preventDefault();
    pan.moved = true;
    suppressClick = true;
    viewport.classList.add('dragging');
    x = pan.x + dx;
    y = pan.y + dy;
    render();
    return;
  }
  if (!pinch || event.touches.length !== 2) return;
  event.preventDefault();
  const current = pinchGeometry(event.touches);
  const zoom = clamp(pinch.scale * (current.distance / pinch.distance) ** 2, fit, maxZoom);
  if (zoom === fit) {
    if (scale !== fit) showOverview();
    return;
  }
  scale = zoom;
  x = current.x - pinch.mapX * scale;
  y = current.y - pinch.mapY * scale;
  render();
}, { passive: false });

function endTouch(event) {
  if (event.touches.length >= 2) return;
  pinch = null;
  pan = null;
  viewport.classList.remove('dragging');
  if (event.touches.length === 1 && !viewport.classList.contains('painting')) {
    startPan(event.touches[0]);
  }
}

viewport.addEventListener('touchend', endTouch);
viewport.addEventListener('touchcancel', endTouch);

document.querySelector('#zoom-out').onclick = () => zoomAt(scale / 1.25);
document.querySelector('#zoom-in').onclick = () => zoomAt(scale * 1.25);
document.querySelector('#overview').onclick = showOverview;

// 下層ページができたら、ここで各看板のリンク先を設定できます。
document.querySelectorAll('[data-place]').forEach(button => {
  button.addEventListener('click', () => {
    const sign = places[button.dataset.place];
    centerOn(
      sign.offsetLeft + sign.offsetWidth / 2,
      sign.offsetTop + sign.offsetHeight / 2,
      Math.max(scale, fit * 2.25, 0.27)
    );
  });
});

viewport.addEventListener('keydown', event => {
  const directions = { ArrowLeft: [1,0], ArrowRight: [-1,0], ArrowUp: [0,1], ArrowDown: [0,-1] };
  const direction = directions[event.key];
  if (!direction) return;
  event.preventDefault();
  x += direction[0] * 70;
  y += direction[1] * 70;
  render();
});

resize();
new ResizeObserver(resize).observe(viewport);

const carHorn = new Audio('assets/car-horn.wav');
carHorn.preload = 'auto';

city.addEventListener('click', event => {
  if (!event.target.closest('.car-horn')) return;
  carHorn.currentTime = 0;
  carHorn.play().catch(() => {
    // Browser audio permissions can prevent playback.
  });
});
