// A phone shows only about a quarter of the hero video's width, so each shot gets its own crop.
// The crop holds still for the whole shot and changes only on the video's own cuts: moving it
// mid-shot fights the real camera movement and looks unnatural.
// Times and positions belong to assets/hero.mp4: if that file is replaced or re-cut, redo them.
// [second the shot starts, center of the crop as a fraction of the video's width]
const SHOTS = [
  [0, .74], // Kids riding toward the camera
  [2.75, .36], // Bike dropped on the lawn
  [4.625, .76], // Dad, then the ball through the hoop
  [7.542, .54], // Boy laughing
  [9.208, .47], // Kids at the front door
  [11.167, .57], // Reaching for a glass
  [12.458, .47], // Filling the glass
  [14.208, .5], // Out-of-focus light
  [15.25, .42], // Drinking, then the girl beside him
  [18.042, .46], // House at dusk
];

export function focusAt(time) {
  // Half a frame of slack, so a cut lands on the new shot's first frame.
  const shot = SHOTS.findLast(([start]) => time + 1 / 48 >= start) || SHOTS[0];
  return shot[1];
}

// object-position percentage that centers `focus` when `visible` (0-1) of the width shows.
export function cropPosition(focus, visible) {
  const left = Math.min(Math.max(focus - visible / 2, 0), 1 - visible);
  return (left / (1 - visible)) * 100;
}

export function initHeroFocus(video) {
  const portrait = window.matchMedia("(max-aspect-ratio: 1/1)");
  const perFrame = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  let visible = 1;
  let pending = 0;

  const place = (time) => {
    if (!portrait.matches || visible >= 1) return;
    video.style.objectPosition = `${cropPosition(focusAt(time), visible).toFixed(2)}% 42%`;
  };
  const measure = () => {
    const ratio = video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9;
    visible = video.clientWidth / (video.clientHeight * ratio);
    place(video.currentTime);
  };
  const onFrame = (now, frame) => {
    pending = 0;
    place(frame ? frame.mediaTime : video.currentTime);
    if (perFrame || !video.paused) follow();
  };
  const follow = () => {
    if (pending || !portrait.matches) return;
    pending = perFrame ? video.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame);
  };
  const sync = () => {
    if (!portrait.matches) video.style.objectPosition = "";
    measure();
    follow();
  };

  sync();
  portrait.addEventListener("change", sync);
  video.addEventListener("loadedmetadata", sync);
  video.addEventListener("play", follow);
  video.addEventListener("seeked", () => place(video.currentTime));
  window.addEventListener("resize", measure);
}
