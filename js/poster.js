// =========================================================
// 1. LISTA DE TUS FOTOS PARA EL FONDO ANIMADO
// Reemplaza los nombres por los archivos reales de tu carpeta /img/
// Puedes agregar tantas como quieras; el código las mezcla y repite
// automáticamente para llenar la pantalla.
// =========================================================
const misFotos = [
  './img/portada/egresada618_resultado.jpg',
  './img/portada/egresada635_resultado.jpg',
  './img/portada/egresada670_resultado.jpg',
  './img/portada/egresada677_resultado.jpg',
  './img/portada/egresada678_resultado.jpg',
  './img/portada/egresada682_resultado.jpg',
  './img/portada/egresada683_resultado.jpg',
  './img/portada/egresada684_resultado.jpg',
  './img/portada/egresada697_resultado.jpg',
  './img/portada/egresada698_resultado.jpg',
  './img/portada/egresada699_resultado.jpg',
  './img/portada/egresada703_resultado.jpg',
  './img/portada/egresada706_resultado.jpg',
  './img/portada/egresada716_resultado.jpg',
  './img/portada/egresada719_resultado.jpg',
  './img/portada/egresada722_resultado.jpg',
  './img/portada/egresada723_resultado.jpg',
  './img/portada/egresada756_resultado.jpg',
  './img/portada/egresada791_resultado.jpg',
  './img/portada/egresada792_resultado.jpg',
  './img/portada/egresada801_resultado.jpg',
  './img/portada/egresada819_resultado.jpg',
  './img/portada/egresada820_resultado.jpg',
  './img/portada/egresada825_resultado.jpg',
  './img/portada/egresada835_resultado.jpg',
  './img/portada/egresada836_resultado.jpg',
  './img/portada/egresada839_resultado.jpg',
  './img/portada/egresada840_resultado.jpg',
  './img/portada/egresada841_resultado.jpg',
  './img/portada/egresada843_resultado.jpg',
  './img/portada/egresada844_resultado.jpg',
  './img/portada/egresada846_resultado.jpg',
  './img/portada/egresada847_resultado.jpg',
  './img/portada/egresada848_resultado.jpg',
  './img/portada/egresada849_resultado.jpg',
  './img/portada/egresada850_resultado.jpg',
  './img/portada/egresada860_resultado.jpg',
  './img/portada/egresada864_resultado.jpg',
  './img/portada/egresada865_resultado.jpg',
  './img/portada/egresada867_resultado.jpg',
  './img/portada/egresada875_resultado.jpg',
  './img/portada/egresada878_resultado.jpg',
  './img/portada/egresada880_resultado.jpg',
  './img/portada/egresada881_resultado.jpg',
  './img/portada/egresada889_resultado.jpg',
  './img/portada/egresada894_resultado.jpg',
  './img/portada/egresada895_resultado.jpg',
  './img/portada/egresada896_resultado.jpg',
  './img/portada/egresada897_resultado.jpg',
  './img/portada/egresada905_resultado.jpg',
  './img/portada/egresada906_resultado.jpg',
  './img/portada/egresada908_resultado.jpg',
  './img/portada/egresada914_resultado.jpg',
  './img/portada/egresada918_resultado.jpg',
  './img/portada/egresada919_resultado.jpg',
  './img/portada/egresada920_resultado.jpg',
  './img/portada/egresada924_resultado.jpg'
];

let assetGroupY = 0;
let scrollStatus = false;
let waitForIt;
let frameCount = 1;
const urlParams = new URLSearchParams(window.location.search);
let disableAnimate = urlParams.get('disableAnimate');
const posterCollection = [];

const POSTER_MIN_MS = 4000;
const POSTER_MAX_WAIT_MS = 12000;
const posterStartTime = Date.now();
window.DABRE_POSTER_READY = false;

function emitPosterReady() {
  if (window.DABRE_POSTER_READY) return;
  window.DABRE_POSTER_READY = true;
  window.dispatchEvent(new CustomEvent('dabre:poster-ready'));
}

const scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true });
const posterShape = new THREE.Shape();

const posterSize = {
  h: 40,
  w: 27,
  padding: 2,
  cols: 11,
  rows: 10
};

const canvasSize = {
  h: window.innerHeight,
  w: window.innerWidth
};

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvasSize.w, canvasSize.h);

roundedRect(posterShape, 0, 0, posterSize.w, posterSize.h, 3);
const posterGeometry = new THREE.ShapeGeometry(posterShape);

const startingY = -posterSize.h - posterSize.padding;
const assetGroup = new THREE.Group();
assetGroup.position.y = startingY;
assetGroup.position.x = -((posterSize.w * posterSize.cols) + (posterSize.padding * (posterSize.cols - 1))) / 2;
scene.add(assetGroup);

const camera = new THREE.PerspectiveCamera(75, canvasSize.w / canvasSize.h * 0.65, 0.01, 1000);
camera.rotation.x = 0.6;
camera.position.z = 100;
camera.position.y = posterSize.h * 1.5;

const spotLight = new THREE.PointLight(0xffffff, 2500, 500);
spotLight.position.set(0, posterSize.h * 1.5, 50);
scene.add(spotLight);

const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
scene.add(ambientLight);

init();
animate();

const postersContainer = document.querySelector('.posters') || document.body;
postersContainer.prepend(renderer.domElement);

document.addEventListener('wheel', (e) => {
  clearTimeout(waitForIt);
  scrollStatus = true;
  scrollPosters(Math.abs(e.deltaY) * 0.15);

  waitForIt = window.setTimeout(() => {
    scrollStatus = false;
  }, 50);
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = (w / h) * 0.65;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});

function animate() {
  if (frameCount % 2 === 0) {
    if (!scrollStatus && !disableAnimate) {
      scrollPosters(0.25);
    }
    frameCount = 1;
    assetGroup.position.y = assetGroupY;
    renderer.render(scene, camera);
  } else {
    frameCount++;
  }
  requestAnimationFrame(animate);
}

function scrollPosters(moveY = 0.1) {
  if (assetGroup.position.y >= 0) {
    loopPosters();
    assetGroupY = startingY;
  } else {
    assetGroupY += moveY;
  }
}

function loopPosters() {
  if (posterCollection.length) {
    const lastY = (posterSize.h * posterCollection.length) + (posterSize.padding * (posterCollection.length - 1));
    for (let i = 0; i < posterCollection.length; i++) {
      const row = posterCollection[i];
      if (row.position.y >= lastY) {
        row.position.y = -startingY;
      } else {
        row.position.y += -startingY;
      }
    }
  }
}

function loadTextureAsync(textureLoader, url) {
  return new Promise((resolve) => {
    const tex = textureLoader.load(
      url,
      () => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(0.037, 0.025);
        resolve(tex);
      },
      undefined,
      () => resolve(tex)
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.037, 0.025);
  });
}

function init() {
  const totalSlots = posterSize.cols * posterSize.rows;
  const assetList = [];

  while (assetList.length < totalSlots) {
    assetList.push(...shuffleList([...misFotos]));
  }

  renderPosters(assetList.slice(0, totalSlots));
}

function renderPosters(assetList) {
  let x = 0;
  let y = 0;
  const textureLoader = new THREE.TextureLoader();
  let rowGroup;
  const textureCache = {};
  const pendingPromises = [];

  assetList.forEach((url, i) => {
    if (i % posterSize.cols === 0) {
      y += posterSize.h + posterSize.padding;
      x = 0;

      rowGroup = new THREE.Group();
      rowGroup.position.y = y;
      assetGroup.add(rowGroup);
      posterCollection.push(rowGroup);
    } else {
      x += posterSize.w + posterSize.padding;
    }

    if (!textureCache[url]) {
      textureCache[url] = textureLoader.load(url);
      textureCache[url].colorSpace = THREE.SRGBColorSpace;
      textureCache[url].wrapS = textureCache[url].wrapT = THREE.RepeatWrapping;
      textureCache[url].repeat.set(0.037, 0.025);
      pendingPromises.push(loadTextureAsync(textureLoader, url));
    }

    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textureCache[url]
    });

    const poster = new THREE.Mesh(posterGeometry, material);
    poster.position.x = x;
    rowGroup.add(poster);
  });

  const maxWaitTimer = window.setTimeout(() => {
    emitPosterReady();
  }, POSTER_MAX_WAIT_MS);

  Promise.all(pendingPromises).then(() => {
    window.clearTimeout(maxWaitTimer);
    const elapsed = Date.now() - posterStartTime;
    const remaining = Math.max(0, POSTER_MIN_MS - elapsed);
    window.setTimeout(emitPosterReady, remaining);
  });
}

function shuffleList(list) {
  const newList = [];
  while (list.length > 0) {
    const random = Math.floor(Math.random() * list.length);
    newList.push(list.splice(random, 1)[0]);
  }
  return newList;
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.moveTo(x, y + radius);
  ctx.lineTo(x, y + height - radius);
  ctx.quadraticCurveTo(x, y + height, x + radius, y + height);
  ctx.lineTo(x + width - radius, y + height);
  ctx.quadraticCurveTo(x + width, y + height, x + width, y + height - radius);
  ctx.lineTo(x + width, y + radius);
  ctx.quadraticCurveTo(x + width, y, x + width - radius, y);
  ctx.lineTo(x + radius, y);
  ctx.quadraticCurveTo(x, y, x, y + radius);
}

window.stopAnimation = () => {
  disableAnimate = 'true';
};
