const track = document.querySelector('.works');
const view = track.querySelector('.view');
const building = track.querySelector('.building');
const entrance = track.querySelector('.ground-floor');
const header = document.querySelector(".masthead");

let travel = 0;
let pendingFrame = 0;

function showFloor() {
  const distance = Math.max(0, Math.min(travel, -track.getBoundingClientRect().top + header.offsetHeight));
  building.style.transform = `translateY(${distance - travel}px)`;
}

function sizeTrack() {
  const viewportHeight = view.clientHeight;
  const entranceTop = entrance.getBoundingClientRect().top - building.getBoundingClientRect().top;
  const entranceSpace = Math.max(0, viewportHeight - entrance.offsetHeight - 14);
  const startingTop = Math.min(viewportHeight * .56, entranceSpace);
  travel = building.offsetHeight <= viewportHeight ? 0 : Math.max(0, Math.round(entranceTop - startingTop));
  document.body.classList.toggle('has-travel',travel > 0);
  track.style.height = `${viewportHeight + travel}px`;
  showFloor();
}

document.body.classList.add('walk-through');
sizeTrack();

const resizeObserver = new ResizeObserver(sizeTrack);
resizeObserver.observe(view);
resizeObserver.observe(building);
window.addEventListener('pageshow', sizeTrack);
window.addEventListener('scroll', () => {
  if (pendingFrame) return;
  pendingFrame = requestAnimationFrame(() => {
    pendingFrame = 0;
    showFloor();
  });
}, { passive: true });
