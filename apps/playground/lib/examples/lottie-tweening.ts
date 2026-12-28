import { ShowcaseExample } from './types';

export const lottieTweeningExample: ShowcaseExample = {
  id: 'lottie-tweening',
  title: 'Lottie Tweening',
  description: 'Interactive example demonstrating smooth transitions between Lottie states',
  category: 'media',
  thumbnail: '/assets/lottie-tweening-thumbnail.png',
  code: `// Native example: LottieTweening.cpp
// Click an emoji to tween to its state.

import { init } from '@thorvg/webcanvas';

const TVG = await init({
  renderer: 'gl',
  locateFile: (path) => '/webcanvas/' + path.split('/').pop()
});

const SIZE = 600;
const canvas = new TVG.Canvas('#canvas', {
  width: SIZE,
  height: SIZE,
});

(async () => {
  const data = await fetch('/assets/lottie/emoji.json').then(res => res.text());

  //LottieAnimation Controller
  const animation = new TVG.LottieAnimation();
  animation.load(data);

  const picture = animation.picture;
  picture.origin(0.5, 0.5);

  //Background
  const shape = new TVG.Shape();
  shape.appendRect(0, 0, SIZE, SIZE);
  shape.fill(50, 50, 50);
  canvas.add(shape);

  //image scaling preserving its aspect ratio
  const { width, height } = picture.size();
  picture.scale((width > height) ? SIZE / width : SIZE / height);
  picture.translate(SIZE / 2, SIZE / 2);
  canvas.add(picture);

  //designed the states: [angry, sad, mourn, wink, laughing]
  const states = [];
  for (let i = 0; i < animation.markersCnt(); i++) {
    states.push(animation.marker(i));
  }

  //set the default state (angry)
  let current = states[0];
  animation.segment(current.name);

  const { fps } = animation.info();
  const tween = { duration: 250, beginTime: 0, active: false };
  let stateBeginTime = performance.now();

  function tweenTo(state) {
    //don't allow the overlapped tweening
    if (state === current) return;

    //reset the current state
    animation.segment(null);

    //the next state begin frame as the tweening "to" frame
    animation.tweenTo(state.begin);

    tween.beginTime = performance.now();
    tween.active = true;
    current = state;
  }

  const el = document.querySelector('#canvas');
  el.onpointerdown = (e) => {
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width * SIZE * canvas.dpr;
    const y = (e.clientY - rect.top) / rect.height * SIZE * canvas.dpr;

    //hit an emoji layer!
    const state = states.find(({ name }) => picture.paint(name)?.intersects(x, y, 1, 1, true));
    if (state) tweenTo(state);
  };

  canvas.render();

  //Run animation loop
  function animate() {
    const now = performance.now();

    if (tween.active) {
      //in this sample, we use linear interpolation. You can vary the progress
      //with a specific interpolation style (e.g., sine, cosine, or spring curves).
      const progress = (now - tween.beginTime) / tween.duration;

      if (progress < 1) {
        animation.tween(progress);
      } else {
        //tweening is over, start to play the desired state
        animation.segment(current.name);
        animation.frame(0);
        tween.active = false;
        stateBeginTime = now;
      }
    } else {
      //play the current state
      const frame = (now - stateBeginTime) / 1000 * fps;
      animation.frame(frame % (current.end - current.begin));
    }

    canvas.update();
    canvas.render();
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
`
};
