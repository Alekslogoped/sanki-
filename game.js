"use strict";

const levels = [
  {
    title: "Р в начале слова",
    gifts: [
      { id: "rocket", name: "Ракета" },
      { id: "robot", name: "Робот" },
      { id: "radio", name: "Рация" },
      { id: "wheel", name: "Руль" },
      { id: "shell", name: "Ракушка" },
      { id: "satchel", name: "Ранец" },
      { id: "skates", name: "Ролики" },
      { id: "mittens", name: "Рукавички" },
      { id: "fish", name: "Рыбка" },
      { id: "daisy", name: "Ромашка" },
    ],
  },
  {
    title: "Р в середине слова",
    gifts: [
      { id: "drum", name: "Барабан" },
      { id: "crown", name: "Корона" },
      { id: "giraffe", name: "Жираф" },
      { id: "crow", name: "Ворона" },
      { id: "pencil", name: "Карандаш" },
      { id: "guitar", name: "Гитара" },
      { id: "stacking-rings", name: "Пирамидка" },
      { id: "parachute", name: "Парашют" },
      { id: "sarafan", name: "Сарафан" },
      { id: "corn", name: "Кукуруза" },
    ],
  },
  {
    title: "Р в конце слова",
    gifts: [
      { id: "balloon", name: "Шар" },
      { id: "axe", name: "Топор" },
      { id: "samovar", name: "Самовар" },
      { id: "cheese", name: "Сыр" },
      { id: "zefir", name: "Зефир" },
      { id: "tomato", name: "Помидор" },
      { id: "traffic-light", name: "Светофор" },
      { id: "rug", name: "Ковёр" },
      { id: "beaver", name: "Бобёр" },
    ],
  },
  {
    title: "Р в стечении согласных",
    gifts: [
      { id: "tractor", name: "Трактор" },
      { id: "truck", name: "Грузовик" },
      { id: "dragon", name: "Дракон" },
      { id: "spring", name: "Пружина" },
      { id: "trumpet", name: "Труба" },
      { id: "firewood", name: "Дрова" },
      { id: "bracelet", name: "Браслет" },
      { id: "mug", name: "Кружка" },
      { id: "pear", name: "Груша" },
      { id: "fruits", name: "Фрукты" },
    ],
  },
];

const $ = selector => document.querySelector(selector);
const scene = $("#scene");
const landscapes = [...$("#landscapes").children];
const village = $("#village");
const houseTemplate = $("#house-template");
const sleigh = $("#sleigh");
const guide = $("#guide");
const parcel = $("#parcel");
const giftPreview = $("#gift-preview");
const title = $("#instruction-title");
const detail = $("#instruction-detail");
const dropButton = $("#drop");
const pauseButton = $("#pause");
const soundButton = $("#sound");
const fullscreenButton = $("#fullscreen");
const progress = $("#progress");
const levelLabel = $("#level-label");
const count = $("#count");
const progressLights = $("#progress-lights");
const controls = $("#controls");
const startScreen = $("#start");
const levelGrid = $("#level-grid");
const levelsButton = $("#levels-button");
const ending = $("#ending");
const nextLevelButton = $("#next-level");
const recall = $("#recall");
const recap = $("#recap");
const announcement = $("#announcement");

const scrollSpeed = .088;
const houseSpacing = .315;
const chimneyX = .75;
const chimneyY = .125;
const views = { home: 0, flying: 1, paused: 2, finished: 3 };
const houseStyles = [
  { hue: 0, yard: ["trees", "fence"] },
  { hue: 320, yard: ["snowman"] },
  { hue: 64, yard: ["trees"] },
  { hue: 245, yard: ["fence"] },
  { hue: 165, yard: ["trees", "snowman"] },
  { hue: 100, yard: ["trees"] },
];

let mode = views.home;
let activeLevel = 0;
let queue = [];
let delivered = 0;
let flightTime = 0;
let lastFrame = null;
let frame = 0;
let activeLandscape = 0;
let houses = [];
let nextHousePosition = .56;
let nextHouseStyle = 0;
let goal = null;
let falling = null;
let message = null;
let finishTime = null;
let soundOn = true;
let audioContext;
let sceneSize;

function measure() {
  const field = scene.getBoundingClientRect();
  const sled = sleigh.getBoundingClientRect();
  const house = houses[0]?.element;
  const houseWidth = house?.offsetWidth || 0;
  const houseHeight = house?.offsetHeight || houseWidth * 450 / 490;
  const ground = house ? parseFloat(getComputedStyle(house).bottom) : 0;
  scene.style.setProperty("--yard-width", Math.max(0, field.width * houseSpacing - houseWidth) + "px");
  sceneSize = {
    width: field.width,
    height: field.height,
    anchor: sled.left - field.left + sled.width * .21,
    dropY: sled.bottom - field.top - 10,
    targetY: field.height - ground - houseHeight * (1 - chimneyY),
    houseWidth,
  };
}

function putGift(image, gift) {
  image.src = "art/" + gift.id + ".webp";
  image.alt = gift.name;
  image.draggable = false;
  return image;
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const swap = Math.floor(Math.random() * (i + 1));
    [result[i], result[swap]] = [result[swap], result[i]];
  }
  return result;
}

function showGift() {
  if (delivered === queue.length) return;
  giftPreview.replaceChildren(putGift(new Image(), queue[delivered]));
  announcement.textContent = "Следующий подарок. " + queue[delivered].name + ".";
}

function updateProgress() {
  count.textContent = delivered + " / " + queue.length;
  progress.setAttribute("aria-label", "Доставлено " + delivered + " из " + queue.length + " подарков");
  [...progressLights.children].forEach((light, index) => light.classList.toggle("lit", index < delivered));
}

function seedHouses(distance) {
  while (nextHousePosition - distance < 1.3) {
    const element = houseTemplate.content.firstElementChild.cloneNode(true);
    const style = houseStyles[nextHouseStyle];
    element.style.setProperty("--trim", style.hue + "deg");
    const yard = element.querySelector(".yard");
    for (const prop of style.yard) {
      const image = new Image();
      image.className = "yard-" + prop;
      image.src = "art/yard-" + prop + ".webp";
      image.alt = "";
      yard.append(image);
    }
    nextHouseStyle = (nextHouseStyle + 1) % houseStyles.length;
    village.append(element);
    houses.push({ element, position: nextHousePosition, delivered: false });
    nextHousePosition += houseSpacing;
  }
}

function changeLandscape(index) {
  if (activeLandscape === index) return;
  landscapes[activeLandscape].classList.remove("current");
  activeLandscape = index;
  landscapes[index].classList.add("current");
}

function updateLandscapes() {
  const housesPerLandscape = Math.max(1, queue.length / landscapes.length);
  const viewDuration = housesPerLandscape * houseSpacing / scrollSpeed;
  const landscape = Math.min(landscapes.length - 1, Math.floor(flightTime / viewDuration));
  changeLandscape(landscape);
  scene.style.setProperty("--pan", -Math.sin(flightTime / 15) * 22 + "px");
}

function visibleGoal(distance) {
  const { width, anchor, houseWidth } = sceneSize;
  const margin = Math.max(26, width * .043);
  let nearest = null;
  let gap = margin;
  while (houses[0] && (houses[0].position - distance) * width < -houseWidth) {
    houses.shift().element.remove();
  }
  seedHouses(distance);
  for (const house of houses) {
    const x = (house.position - distance) * width;
    house.x = x;
    house.element.style.transform = "translate3d(" + (x - houseWidth * chimneyX) + "px,0,0)";
    const delta = Math.abs(anchor - x);
    if (!house.delivered && delta < gap) {
      nearest = house;
      gap = delta;
    }
  }
  return nearest;
}

function highlight(target) {
  if (goal !== target) {
    goal?.element.classList.remove("ready");
    goal = target;
    goal?.element.classList.add("ready");
    dropButton.classList.toggle("drop-ready", Boolean(goal));
  }
  guide.hidden = !goal;
  if (goal) {
    const { anchor, dropY, targetY } = sceneSize;
    const span = Math.hypot(goal.x - anchor, targetY - dropY);
    const angle = Math.atan2(goal.x - anchor, targetY - dropY);
    guide.style.cssText = `left:${anchor}px;top:${dropY}px;height:${span}px;transform-origin:top;transform:rotate(${-angle}rad)`;
  }
}

function instructions() {
  if (mode === views.home || mode === views.paused) return;
  let nextTitle = "Назови подарок";
  let nextDetail = "Сбрось его над трубой.";
  if (delivered === queue.length) {
    nextTitle = "Все подарки доставлены!";
    nextDetail = "";
  } else if (falling) {
    nextTitle = "Подарок летит";
    nextDetail = "";
  } else if (goal) {
    nextTitle = "Труба под санями!";
    nextDetail = "Нажми «Сбросить».";
  } else if (message && flightTime < message.until) {
    nextTitle = message.title;
    nextDetail = message.detail;
  } else if (flightTime > 0) {
    nextDetail = "Дед Мороз везёт…";
  }
  if (title.textContent !== nextTitle) title.textContent = nextTitle;
  if (detail.textContent !== nextDetail) detail.textContent = nextDetail;
}

function playChime(notes) {
  if (!soundOn) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    const start = audioContext.currentTime;
    notes.forEach((frequency, index) => {
      const at = start + index * .14;
      const gain = audioContext.createGain();
      const tone = audioContext.createOscillator();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.086, at + .018);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .4);
      tone.connect(gain);
      gain.connect(audioContext.destination);
      tone.start(at);
      tone.stop(at + .42);
    });
  } catch {
    // The flight can continue if the browser has no active audio output.
  }
}

function dropGift() {
  if (mode !== views.flying || falling || delivered === queue.length) return;
  falling = { target: goal, at: flightTime, duration: goal ? .58 : .63 };
  message = null;
  dropButton.disabled = true;
  parcel.src = giftPreview.firstElementChild.src;
  updateParcel(flightTime * scrollSpeed);
  parcel.hidden = false;
  highlight(null);
  playChime([392]);
}

function updateParcel(distance) {
  const time = Math.min(1, (flightTime - falling.at) / falling.duration);
  const { anchor, dropY, targetY, width, height } = sceneSize;
  const endX = falling.target ? (falling.target.position - distance) * width : anchor - width * .045;
  const endY = falling.target ? targetY : height * .85;
  const x = anchor + (endX - anchor) * time;
  const y = dropY + (endY - dropY) * time * time;
  parcel.style.transform = `translate(${x}px,${y}px) translate(-50%,-55%) rotate(${time * 30}deg) scale(${1 - time * .73})`;
  if (time < 1) return;

  const target = falling.target;
  falling = null;
  parcel.hidden = true;
  if (target) {
    target.delivered = true;
    target.element.classList.add("delivered");
    delivered++;
    updateProgress();
    if (delivered === queue.length) {
      finishTime = flightTime + 1.55;
      giftPreview.hidden = true;
      playChime([523.25, 659.25, 783.99, 1046.50]);
      announcement.textContent = "Все подарки доставлены.";
      return;
    }
    playChime([783.99, 1046.50]);
    showGift();
    message = { title: "Подарок доставлен!", detail: "Назови следующий подарок.", until: flightTime + 1.7 };
  } else {
    message = { title: "Попробуй ещё раз", detail: "Подожди, пока труба окажется под санями.", until: flightTime + 2.1 };
    announcement.textContent = message.title + ". " + message.detail;
  }
  dropButton.disabled = false;
}

function paint() {
  const distance = flightTime * scrollSpeed;
  const target = visibleGoal(distance);
  updateLandscapes();
  if (falling) updateParcel(distance);
  const canAim = mode === views.flying && !falling && delivered < queue.length && !target?.delivered;
  highlight(canAim ? target : null);
  instructions();
}

function tick(timestamp) {
  if (mode !== views.flying) return;
  if (lastFrame !== null) flightTime += Math.min(.065, (timestamp - lastFrame) / 1000);
  lastFrame = timestamp;
  paint();
  if (finishTime !== null && flightTime >= finishTime) {
    mode = views.finished;
    scene.classList.remove("flying");
    pauseButton.disabled = true;
    ending.showModal();
    return;
  }
  frame = requestAnimationFrame(tick);
}

function startFlight() {
  mode = views.flying;
  scene.classList.remove("paused");
  scene.classList.add("flying");
  pauseButton.disabled = false;
  dropButton.disabled = Boolean(falling) || delivered === queue.length;
  pauseButton.setAttribute("aria-label", "Пауза");
  pauseButton.title = "Пауза";
  pauseButton.classList.remove("resume");
  lastFrame = null;
  measure();
  frame = requestAnimationFrame(tick);
}

function togglePause() {
  if (mode === views.flying) {
    mode = views.paused;
    cancelAnimationFrame(frame);
    scene.classList.replace("flying", "paused");
    dropButton.disabled = true;
    pauseButton.setAttribute("aria-label", "Продолжить");
    pauseButton.title = "Продолжить";
    pauseButton.classList.add("resume");
    paint();
  } else if (mode === views.paused) {
    startFlight();
  }
}

function resetFlight() {
  cancelAnimationFrame(frame);
  if (ending.open) ending.close();
  mode = views.home;
  scene.classList.remove("flying", "paused");
  delivered = 0;
  flightTime = 0;
  highlight(null);
  falling = null;
  parcel.hidden = true;
  message = null;
  finishTime = null;
  nextHousePosition = .56;
  nextHouseStyle = 0;
  houses = [];
  village.replaceChildren();
  seedHouses(0);
  measure();
  recall.setAttribute("aria-expanded", "false");
  recall.textContent = "Подсказка";
  recap.hidden = true;
  paint();
}

function showLevelMenu(focus = true) {
  resetFlight();
  startScreen.hidden = false;
  giftPreview.hidden = true;
  controls.hidden = true;
  progress.hidden = true;
  levelsButton.hidden = true;
  pauseButton.hidden = true;
  announcement.textContent = "";
  if (focus) levelGrid.children[activeLevel].focus({ preventScroll: true });
}

function playLevel(index, replay = false) {
  activeLevel = index;
  const level = levels[index];
  queue = replay ? shuffle(level.gifts) : [...level.gifts];
  resetFlight();
  levelLabel.textContent = level.title;
  progressLights.replaceChildren(...queue.map(() => {
    const light = document.createElement("span");
    light.className = "progress-light";
    return light;
  }));
  nextLevelButton.textContent = index + 1 < levels.length ? "Следующий уровень" : "К уровням";
  showGift();
  updateProgress();
  startScreen.hidden = true;
  giftPreview.hidden = false;
  controls.hidden = false;
  progress.hidden = false;
  levelsButton.hidden = false;
  pauseButton.hidden = false;
  startFlight();
  dropButton.focus({ preventScroll: true });
}

function makeSnow() {
  const layers = [
    { container: $("#snow-distant"), count: 54, size: 1.7, duration: 11, drift: 2.5, opacity: .4 },
    { container: $("#snow-near"), count: 26, size: 3.5, duration: 6, drift: 6, opacity: .58 },
  ];
  for (const layer of layers) {
    const flakes = document.createDocumentFragment();
    for (let index = 0; index < layer.count; index++) {
      const flake = document.createElement("span");
      const duration = layer.duration + Math.random() * 6;
      flake.className = "flake";
      flake.style.left = (index + Math.random()) / layer.count * 112 + "%";
      flake.style.setProperty("--size", layer.size + Math.random() * 2.4 + "px");
      flake.style.setProperty("--opacity", layer.opacity + Math.random() * .26);
      flake.style.setProperty("--duration", duration + "s");
      flake.style.setProperty("--drift", -(layer.drift + Math.random() * 4) + "vw");
      flake.style.setProperty("--rest-y", Math.random() * 99 + "%");
      flake.style.animationDelay = -Math.random() * duration + "s";
      flakes.append(flake);
    }
    layer.container.append(flakes);
  }
}

soundButton.addEventListener("click", () => {
  soundOn = !soundOn;
  soundButton.setAttribute("aria-pressed", String(soundOn));
  $("#sound-icon").textContent = soundOn ? "♪" : "×";
});
fullscreenButton.hidden = !document.fullscreenEnabled;
fullscreenButton.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreenButton.hidden = true;
  }
});
document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "Выйти из полноэкранного режима" : "На весь экран";
  fullscreenButton.title = label;
  fullscreenButton.setAttribute("aria-label", label);
});

recall.addEventListener("click", () => {
  if (recap.hidden) recap.replaceChildren(...queue.map(gift => putGift(new Image(), gift)));
  recap.hidden = !recap.hidden;
  recall.textContent = recap.hidden ? "Подсказка" : "Скрыть подсказку";
  recall.setAttribute("aria-expanded", String(!recap.hidden));
});
ending.addEventListener("cancel", event => event.preventDefault());
$("#restart").addEventListener("click", () => playLevel(activeLevel, true));
nextLevelButton.addEventListener("click", () => {
  if (activeLevel + 1 < levels.length) playLevel(activeLevel + 1);
  else showLevelMenu();
});
levelsButton.addEventListener("click", () => showLevelMenu());
pauseButton.addEventListener("click", togglePause);
dropButton.addEventListener("click", dropGift);
document.addEventListener("keydown", event => {
  if (event.code !== "Space" || event.repeat || event.target.closest("button") || mode !== views.flying) return;
  event.preventDefault();
  dropGift();
});

makeSnow();
levelGrid.replaceChildren(...levels.map((level, index) => {
  const button = document.createElement("button");
  const name = document.createElement("span");
  const size = document.createElement("small");
  name.textContent = level.title;
  size.textContent = level.gifts.length + " подарков";
  button.className = "level-option";
  button.type = "button";
  button.append(name, size);
  button.addEventListener("click", () => playLevel(index));
  return button;
}));
showLevelMenu(false);
const updateGeometry = () => {
  measure();
  paint();
};
new ResizeObserver(updateGeometry).observe(scene);
sleigh.querySelector("img").addEventListener("load", updateGeometry);
window.addEventListener("load", updateGeometry);
