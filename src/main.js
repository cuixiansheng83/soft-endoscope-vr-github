import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { VRButton } from "three/addons/webxr/VRButton.js";

const canvas = document.querySelector("#scene");
const scoreValue = document.querySelector("#scoreValue");
const stepIndexEl = document.querySelector("#stepIndex");
const selectedToolEl = document.querySelector("#selectedTool");
const stepTitleEl = document.querySelector("#stepTitle");
const stepTextEl = document.querySelector("#stepText");
const stepProgressEl = document.querySelector("#stepProgress");
const taskListEl = document.querySelector("#taskList");
const feedbackEl = document.querySelector("#feedback");
const prevBtn = document.querySelector("#prevBtn");
const nextBtn = document.querySelector("#nextBtn");
const resetBtn = document.querySelector("#resetBtn");

const toolDefs = [
  { id: "wipe", name: "湿纱布", icon: "擦", color: 0x9be7ff, pos: [-2.45, 1.02, 1.05], type: "pad" },
  { id: "syringe", name: "冲洗器", icon: "冲", color: 0x88f3c6, pos: [-1.75, 1.02, 1.12], type: "syringe" },
  { id: "leakTester", name: "泄漏测试器", icon: "压", color: 0xf5c84c, pos: [-1.05, 1.02, 1.12], type: "tester" },
  { id: "valveTray", name: "阀门托盘", icon: "拆", color: 0xc7b7ff, pos: [-0.28, 1.02, 1.15], type: "tray" },
  { id: "detergent", name: "酶洗液", icon: "液", color: 0x62d5ff, pos: [0.48, 1.02, 1.14], type: "bottle" },
  { id: "brush", name: "通道刷", icon: "刷", color: 0xffa0b7, pos: [1.2, 1.02, 1.12], type: "brush" },
  { id: "magnifier", name: "放大镜", icon: "检", color: 0xd0f06a, pos: [1.92, 1.02, 1.08], type: "magnifier" },
  { id: "hld", name: "HLD 连接器", icon: "消", color: 0x7dd3fc, pos: [2.65, 1.02, 0.94], type: "connector" },
  { id: "airGun", name: "压缩空气", icon: "干", color: 0xffffff, pos: [2.66, 1.02, 0.36], type: "air" },
  { id: "recordSheet", name: "追溯记录", icon: "记", color: 0xf7f0a2, pos: [2.66, 1.02, -0.24], type: "tablet" },
];

const steps = [
  {
    id: "preclean",
    title: "床旁预清洁",
    text: "选择湿纱布擦拭插入管污染标记，再用冲洗器处理吸引/活检通道，模拟检查结束后的即时预清洁。",
    actions: [
      { id: "wipeTube", tool: "wipe", target: "insertionTube", label: "沿插入管擦拭可见污染", done: "插入管外表面已擦拭。" },
      { id: "flushBedside", tool: "syringe", target: "suctionPort", label: "冲洗吸引/活检通道", done: "床旁通道冲洗已完成。" },
    ],
  },
  {
    id: "leak",
    title: "泄漏测试",
    text: "在完全浸泡前连接泄漏测试器，维持压力并观察水下有无气泡；异常时应停止流程并隔离送修。",
    actions: [
      { id: "connectLeak", tool: "leakTester", target: "leakPort", label: "连接泄漏测试接口", done: "泄漏测试接口已连接。" },
      { id: "submergeLeak", tool: "leakTester", target: "basinWater", label: "在水中观察气泡", done: "未见连续气泡，测试通过。" },
    ],
  },
  {
    id: "disassemble",
    title: "拆卸与酶洗浸泡",
    text: "拆下阀门和可拆部件，按 IFU 配制兼容清洗液，让污染物在手工刷洗前充分润湿。",
    actions: [
      { id: "removeValves", tool: "valveTray", target: "valves", label: "拆下阀门并放入托盘", done: "阀门与可拆部件已分离。" },
      { id: "doseDetergent", tool: "detergent", target: "detergentBasin", label: "加入清洗液并浸泡", done: "清洗液已覆盖污染区域。" },
    ],
  },
  {
    id: "brush",
    title: "手工刷洗通道",
    text: "选择合适直径的一次性/清洁通道刷，刷洗所有可接近通道，直到刷头退出端无可见污染。",
    actions: [
      { id: "brushBiopsy", tool: "brush", target: "biopsyChannel", label: "刷洗活检通道", done: "活检通道已刷洗。" },
      { id: "brushSuction", tool: "brush", target: "suctionChannel", label: "刷洗吸引通道", done: "吸引通道已刷洗。" },
      { id: "brushAirWater", tool: "brush", target: "airWaterChannel", label: "刷洗送气/送水通道", done: "送气/送水通道已刷洗。" },
    ],
  },
  {
    id: "rinse",
    title: "冲洗与漂洗",
    text: "用冲洗器让清洗液和松脱污物离开每条通道；再以洁净水漂洗外表面和端部。",
    actions: [
      { id: "flushBiopsy", tool: "syringe", target: "flushPortA", label: "脉冲冲洗活检通道", done: "活检通道已冲净。" },
      { id: "flushSuction", tool: "syringe", target: "flushPortB", label: "脉冲冲洗吸引通道", done: "吸引通道已冲净。" },
      { id: "rinseTip", tool: "syringe", target: "distalTip", label: "漂洗端部与外表面", done: "端部与外表面已漂洗。" },
    ],
  },
  {
    id: "inspect",
    title: "目视检查",
    text: "用放大镜检查端部、通道开口和控制部，发现残留时应回到手工清洗，而不是直接进入消毒。",
    actions: [
      { id: "inspectTip", tool: "magnifier", target: "distalTip", label: "检查 distal tip", done: "端部未见残留。" },
      { id: "inspectPorts", tool: "magnifier", target: "portCluster", label: "检查通道开口", done: "通道开口检查完成。" },
    ],
  },
  {
    id: "hld",
    title: "高水平消毒 / AER",
    text: "连接各通道，确认消毒剂/设备循环与接触时间符合 IFU；此处模拟 HLD 或自动内镜清洗消毒机流程。",
    actions: [
      { id: "connectHld", tool: "hld", target: "connectorSet", label: "连接所有通道接头", done: "通道接头已确认连接。" },
      { id: "runCycle", tool: "hld", target: "hldBasin", label: "启动并完成 HLD 循环", done: "HLD 循环已完成。" },
    ],
  },
  {
    id: "dryStore",
    title: "干燥、存放与追溯",
    text: "用过滤/医用压缩空气干燥通道，垂直悬挂或按院内柜体要求存放，并完成批次追溯记录。",
    actions: [
      { id: "dryChannels", tool: "airGun", target: "dryChannels", label: "吹干内部通道", done: "通道水分已排出。" },
      { id: "hangScope", tool: "airGun", target: "cabinetHook", label: "确认垂直悬挂状态", done: "内镜已进入干燥存放柜。" },
      { id: "record", tool: "recordSheet", target: "logPad", label: "记录操作者、设备与批次", done: "追溯记录已完成。" },
    ],
  },
];

const targetDefs = [
  { id: "insertionTube", label: "插入管污染", pos: [-0.3, 1.03, 0.0], color: 0xff7171 },
  { id: "suctionPort", label: "吸引/活检口", pos: [-1.86, 1.2, 0.1], color: 0x88f3c6 },
  { id: "leakPort", label: "泄漏接口", pos: [-2.06, 1.2, -0.18], color: 0xf5c84c },
  { id: "basinWater", label: "水中观察", pos: [0.13, 1.0, -0.2], color: 0x7dd3fc, scale: 1.25 },
  { id: "valves", label: "阀门组", pos: [-1.65, 1.27, 0.48], color: 0xc7b7ff },
  { id: "detergentBasin", label: "清洗液", pos: [0.55, 1.02, -0.35], color: 0x62d5ff, scale: 1.18 },
  { id: "biopsyChannel", label: "活检通道", pos: [-1.28, 1.19, 0.38], color: 0xffa0b7 },
  { id: "suctionChannel", label: "吸引通道", pos: [-1.55, 1.17, -0.05], color: 0xffa0b7 },
  { id: "airWaterChannel", label: "送气/送水", pos: [-1.42, 1.3, 0.15], color: 0xffa0b7 },
  { id: "flushPortA", label: "活检冲洗口", pos: [-1.28, 1.19, 0.38], color: 0x88f3c6 },
  { id: "flushPortB", label: "吸引冲洗口", pos: [-1.55, 1.17, -0.05], color: 0x88f3c6 },
  { id: "distalTip", label: "端部", pos: [1.58, 1.04, 0.38], color: 0xd0f06a },
  { id: "portCluster", label: "通道开口", pos: [-1.5, 1.22, 0.15], color: 0xd0f06a },
  { id: "connectorSet", label: "通道接头", pos: [1.72, 1.17, -0.68], color: 0x7dd3fc },
  { id: "hldBasin", label: "HLD 循环", pos: [2.24, 1.05, -0.26], color: 0x7dd3fc, scale: 1.2 },
  { id: "dryChannels", label: "干燥通道", pos: [-1.38, 1.25, 0.08], color: 0xffffff },
  { id: "cabinetHook", label: "存放柜", pos: [-2.72, 1.55, -0.62], color: 0xffffff, scale: 1.1 },
  { id: "logPad", label: "追溯记录", pos: [2.58, 1.12, -0.84], color: 0xf7f0a2 },
];

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.xr.enabled = true;
document.body.appendChild(VRButton.createButton(renderer));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071116);
scene.fog = new THREE.Fog(0x071116, 6, 14);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.05, 80);
camera.position.set(0, 2.18, 4.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.03, -0.1);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 2.2;
controls.maxDistance = 7.2;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const interactables = [];
const tools = new Map();
const targets = new Map();
const actionState = new Map();
const actionBursts = [];
let selectedTool = null;
let selectedToolGroup = null;
let currentStep = 0;
let score = 100;
let hovered = null;

const materials = {
  steel: new THREE.MeshStandardMaterial({ color: 0x9bb1b8, roughness: 0.35, metalness: 0.38 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x0f1418, roughness: 0.72 }),
  blueRubber: new THREE.MeshStandardMaterial({ color: 0x1e4860, roughness: 0.63 }),
  table: new THREE.MeshStandardMaterial({ color: 0x44545b, roughness: 0.4, metalness: 0.15 }),
  water: new THREE.MeshPhysicalMaterial({
    color: 0x1fa8c8,
    transparent: true,
    opacity: 0.45,
    roughness: 0.08,
    metalness: 0,
    transmission: 0.28,
  }),
  glass: new THREE.MeshPhysicalMaterial({
    color: 0xc5f8ff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    transmission: 0.48,
  }),
};

buildRoom();
buildSinkAndScope();
buildTools();
buildTargets();
const board = buildTrainingBoard();
const controllers = buildControllers();
activateStep(0);

window.addEventListener("resize", onResize);
renderer.domElement.addEventListener("pointermove", onPointerMove);
renderer.domElement.addEventListener("pointerdown", onPointerDown);
prevBtn.addEventListener("click", () => activateStep(Math.max(0, currentStep - 1)));
nextBtn.addEventListener("click", () => {
  if (isStepComplete()) activateStep(Math.min(steps.length - 1, currentStep + 1));
  else warn("请先完成当前步骤的所有关键动作。");
});
resetBtn.addEventListener("click", resetTraining);

renderer.setAnimationLoop(animate);

function buildRoom() {
  scene.add(new THREE.HemisphereLight(0xcfefff, 0x17313a, 1.35));

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(-2.8, 5.2, 3.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 12;
  scene.add(keyLight);

  const accent = new THREE.PointLight(0x2dd4bf, 4.2, 8);
  accent.position.set(2.4, 2.4, 1.6);
  scene.add(accent);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: 0x142329, roughness: 0.82 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0x0d2026, roughness: 0.76 });
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), wallMat);
  backWall.position.set(0, 2.5, -3.2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const grid = new THREE.GridHelper(12, 24, 0x1a4850, 0x173036);
  grid.position.y = 0.01;
  scene.add(grid);

  for (let i = 0; i < 4; i += 1) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.04, 2.2),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.5 }),
    );
    strip.position.set(-4.2 + i * 2.8, 2.9, -3.16);
    strip.rotation.z = Math.PI / 2;
    scene.add(strip);
  }
}

function buildSinkAndScope() {
  const table = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 2.25), materials.table);
  table.position.set(0, 0.82, 0.08);
  table.castShadow = true;
  table.receiveShadow = true;
  scene.add(table);

  const sink = new THREE.Group();
  const basinMat = new THREE.MeshStandardMaterial({ color: 0x6f858b, roughness: 0.32, metalness: 0.45 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.2, 1.55), basinMat);
  base.position.y = 0.92;
  const rimA = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.18, 0.08), basinMat);
  rimA.position.set(0, 1.05, 0.82);
  const rimB = rimA.clone();
  rimB.position.z = -0.82;
  const rimC = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 1.65), basinMat);
  rimC.position.set(-2.05, 1.05, 0);
  const rimD = rimC.clone();
  rimD.position.x = 2.05;
  [base, rimA, rimB, rimC, rimD].forEach((mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    sink.add(mesh);
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 1.24), materials.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 1.01, 0);
  water.name = "basinWaterSurface";
  sink.add(water);
  scene.add(sink);

  const hldTank = new THREE.Group();
  hldTank.position.set(2.35, 0.95, -0.45);
  const tankBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.12, 0.52, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x153540, roughness: 0.42, metalness: 0.1 }),
  );
  tankBase.castShadow = true;
  tankBase.receiveShadow = true;
  hldTank.add(tankBase);
  const chemical = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.78), materials.water);
  chemical.position.y = 0.22;
  hldTank.add(chemical);
  hldTank.add(createTextSprite("HLD / AER", 0.8, 0.26, 0xffffff));
  hldTank.children[hldTank.children.length - 1].position.set(0, 0.47, 0.51);
  scene.add(hldTank);

  const cabinet = new THREE.Group();
  cabinet.position.set(-2.88, 1.05, -0.7);
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.75, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x20333b, roughness: 0.58, metalness: 0.18 }),
  );
  frame.castShadow = true;
  cabinet.add(frame);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.03), materials.glass);
  glass.position.z = 0.13;
  cabinet.add(glass);
  const rail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.54, 16),
    new THREE.MeshStandardMaterial({ color: 0xdde9eb, roughness: 0.2, metalness: 0.5 }),
  );
  rail.position.set(0, 0.62, 0.15);
  rail.rotation.z = Math.PI / 2;
  cabinet.add(rail);
  cabinet.add(createTextSprite("干燥存放", 0.72, 0.2, 0xffffff));
  cabinet.children[cabinet.children.length - 1].position.set(0, 1.02, 0.16);
  scene.add(cabinet);

  const scope = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.78, 1.08, 0.2),
    new THREE.Vector3(-1.25, 1.02, -0.46),
    new THREE.Vector3(-0.32, 1.02, -0.35),
    new THREE.Vector3(0.35, 1.04, 0.34),
    new THREE.Vector3(1.12, 1.02, 0.12),
    new THREE.Vector3(1.58, 1.04, 0.38),
  ]);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, 0.035, 16, false), materials.rubber);
  tube.castShadow = true;
  tube.receiveShadow = true;
  scope.add(tube);

  const controlBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 8, 18), materials.blueRubber);
  controlBody.position.set(-1.86, 1.13, 0.18);
  controlBody.rotation.z = Math.PI * 0.38;
  controlBody.castShadow = true;
  scope.add(controlBody);

  const connector = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 18), materials.steel);
  connector.position.set(-2.11, 1.2, -0.14);
  connector.rotation.x = Math.PI / 2;
  connector.castShadow = true;
  scope.add(connector);

  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 24, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.4, metalness: 0.18 }),
  );
  tip.position.set(1.58, 1.04, 0.38);
  tip.castShadow = true;
  scope.add(tip);

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.03, 20),
    new THREE.MeshBasicMaterial({ color: 0x87e8ff, transparent: true, opacity: 0.8 }),
  );
  lens.position.set(1.62, 1.06, 0.42);
  lens.rotation.y = -Math.PI * 0.22;
  scope.add(lens);

  for (let i = 0; i < 8; i += 1) {
    const spot = new THREE.Mesh(
      new THREE.SphereGeometry(0.025 + (i % 2) * 0.008, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.85 }),
    );
    const p = curve.getPoint(0.16 + i * 0.075);
    spot.position.copy(p).add(new THREE.Vector3(0, 0.045 + (i % 3) * 0.008, 0.02 * Math.sin(i)));
    spot.name = "soilSpot";
    scope.add(spot);
  }

  scene.add(scope);
}

function buildTools() {
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(5.72, 0.08, 0.46),
    new THREE.MeshStandardMaterial({ color: 0x17282e, roughness: 0.65 }),
  );
  shelf.position.set(0.12, 0.965, 1.08);
  shelf.receiveShadow = true;
  scene.add(shelf);

  for (const def of toolDefs) {
    const tool = new THREE.Group();
    tool.position.set(...def.pos);
    tool.userData = { kind: "tool", id: def.id };
    tools.set(def.id, tool);

    const colorMat = new THREE.MeshStandardMaterial({
      color: def.color,
      roughness: 0.43,
      metalness: def.type === "connector" || def.type === "air" ? 0.22 : 0.04,
      emissive: new THREE.Color(def.color).multiplyScalar(0.08),
    });
    makeToolShape(def, colorMat, tool);

    const label = createTextSprite(`${def.icon} ${def.name}`, 0.62, 0.18, 0xffffff);
    label.position.set(0, 0.22, 0);
    tool.add(label);
    tool.traverse((child) => registerInteractable(child, { kind: "tool", id: def.id }));
    scene.add(tool);
  }
}

function makeToolShape(def, material, group) {
  let main;
  if (def.type === "pad") {
    main = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.24), material);
  } else if (def.type === "syringe") {
    main = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.38, 18), material);
    main.rotation.z = Math.PI / 2;
    const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 14), materials.steel);
    plunger.position.x = -0.3;
    plunger.rotation.z = Math.PI / 2;
    group.add(plunger);
  } else if (def.type === "tester") {
    main = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), material);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.01, 8, 48), materials.rubber);
    hose.rotation.x = Math.PI / 2;
    hose.position.z = -0.03;
    group.add(hose);
  } else if (def.type === "tray") {
    main = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.25), material);
    const valveA = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 16), materials.steel);
    valveA.position.set(-0.08, 0.06, 0);
    const valveB = valveA.clone();
    valveB.position.x = 0.08;
    group.add(valveA, valveB);
  } else if (def.type === "bottle") {
    main = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 8, 18), material);
    main.rotation.z = Math.PI;
  } else if (def.type === "brush") {
    main = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 12), material);
    main.rotation.z = Math.PI / 2;
    const bristles = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 16), material);
    bristles.position.x = 0.28;
    bristles.rotation.z = Math.PI / 2;
    group.add(bristles);
  } else if (def.type === "magnifier") {
    main = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 12, 48), material);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.095, 40), materials.glass);
    glass.rotation.z = Math.PI / 2;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 12), material);
    handle.position.set(0.14, -0.12, 0);
    handle.rotation.z = -Math.PI / 4;
    group.add(glass, handle);
  } else if (def.type === "connector") {
    main = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.18), material);
    for (let i = 0; i < 3; i += 1) {
      const port = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 12), materials.steel);
      port.position.set(-0.1 + i * 0.1, 0.06, 0);
      port.rotation.x = Math.PI / 2;
      group.add(port);
    }
  } else if (def.type === "air") {
    main = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 18), material);
    main.rotation.z = Math.PI / 2;
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 18), material);
    nozzle.position.x = 0.22;
    nozzle.rotation.z = -Math.PI / 2;
    group.add(nozzle);
  } else {
    main = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.2), material);
  }

  if (def.type === "tablet") {
    main = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.035, 0.23),
      new THREE.MeshStandardMaterial({ color: 0x26333a, roughness: 0.45, metalness: 0.06 }),
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.26, 0.16),
      new THREE.MeshBasicMaterial({ color: 0xf7f0a2, transparent: true, opacity: 0.84 }),
    );
    screen.position.y = 0.021;
    screen.rotation.x = -Math.PI / 2;
    group.add(screen);
  }

  main.castShadow = true;
  main.receiveShadow = true;
  group.add(main);
}

function buildTargets() {
  for (const def of targetDefs) {
    const group = new THREE.Group();
    group.position.set(...def.pos);
    group.userData = { kind: "target", id: def.id };

    const scale = def.scale || 1;
    const ringMat = new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.74,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13 * scale, 0.008, 8, 50), ringMat);
    ring.rotation.x = Math.PI / 2;
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 * scale, 18, 12),
      new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
    );
    group.add(ring, core);

    const label = createTextSprite(def.label, 0.64, 0.18, 0xffffff);
    label.position.set(0, 0.19 * scale, 0);
    group.add(label);

    group.visible = false;
    targets.set(def.id, group);
    group.traverse((child) => registerInteractable(child, { kind: "target", id: def.id }));
    scene.add(group);
  }
}

function buildTrainingBoard() {
  const boardCanvas = document.createElement("canvas");
  boardCanvas.width = 1024;
  boardCanvas.height = 512;
  const texture = new THREE.CanvasTexture(boardCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.95, 1.48),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true }),
  );
  boardMesh.position.set(0, 2.18, -1.9);
  scene.add(boardMesh);
  return { mesh: boardMesh, texture, canvas: boardCanvas };
}

function buildControllers() {
  const result = [];
  const lineGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -3),
  ]);
  for (let i = 0; i < 2; i += 1) {
    const controller = renderer.xr.getController(i);
    controller.addEventListener("selectstart", () => handleControllerSelect(controller));
    const line = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: i === 0 ? 0x2dd4bf : 0xf5c84c, transparent: true, opacity: 0.72 }),
    );
    line.name = "controllerRay";
    controller.add(line);
    scene.add(controller);
    result.push(controller);
  }
  return result;
}

function registerInteractable(object, data) {
  if (!object.isMesh && !object.isSprite && !object.isLine) return;
  object.userData = { ...object.userData, ...data, interactable: true };
  interactables.push(object);
}

function activateStep(index) {
  currentStep = index;
  selectedTool = null;
  updateToolSelection();
  ensureStepState(index);
  updateTargets();
  updateUI();
  updateBoard();
}

function ensureStepState(index) {
  const step = steps[index];
  if (!actionState.has(step.id)) {
    actionState.set(
      step.id,
      new Map(step.actions.map((action) => [action.id, false])),
    );
  }
}

function isStepComplete(index = currentStep) {
  const step = steps[index];
  const state = actionState.get(step.id);
  return step.actions.every((action) => state?.get(action.id));
}

function updateTargets() {
  const currentActions = new Set();
  const step = steps[currentStep];
  const state = actionState.get(step.id);
  for (const action of step.actions) {
    if (!state.get(action.id)) currentActions.add(action.target);
  }
  for (const [id, target] of targets) {
    target.visible = currentActions.has(id);
    target.children.forEach((child) => {
      if (child.material?.opacity !== undefined) child.material.opacity = child.isSprite ? 1 : 0.74;
    });
  }
}

function handlePick(object) {
  const data = findInteractionData(object);
  if (!data) return;
  if (data.kind === "tool") {
    selectedTool = data.id;
    updateToolSelection();
    const toolName = toolDefs.find((tool) => tool.id === data.id)?.name || data.id;
    say(`已选择：${toolName}。现在点选发光目标。`, "good");
    return;
  }
  if (data.kind === "target") {
    applyToolToTarget(data.id);
  }
}

function findInteractionData(object) {
  let current = object;
  while (current) {
    if (current.userData?.interactable) return current.userData;
    current = current.parent;
  }
  return null;
}

function applyToolToTarget(targetId) {
  const step = steps[currentStep];
  const state = actionState.get(step.id);
  const action = step.actions.find((candidate) => candidate.target === targetId && !state.get(candidate.id));

  if (!action) {
    warn("这个目标不属于当前步骤，先跟随左侧步骤面板完成当前动作。");
    return;
  }

  if (!selectedTool) {
    warn("请先选择合适工具，再操作发光目标。");
    return;
  }

  if (selectedTool !== action.tool) {
    const expected = toolDefs.find((tool) => tool.id === action.tool)?.name || action.tool;
    const actual = toolDefs.find((tool) => tool.id === selectedTool)?.name || selectedTool;
    score = Math.max(0, score - 4);
    updateScore();
    warn(`${actual} 不适合这个动作。这里需要使用「${expected}」。`);
    return;
  }

  state.set(action.id, true);
  triggerActionEffect(targetId, action);
  say(action.done, "good");
  updateTargets();
  updateUI();
  updateBoard();

  if (isStepComplete()) {
    say(currentStep === steps.length - 1 ? "训练完成。可重置后再练习一次。" : "本步骤完成，可进入下一步。", "good");
  }
}

function triggerActionEffect(targetId, action) {
  const target = targets.get(targetId);
  if (!target) return;

  const burstColor = new THREE.Color(targetDefs.find((def) => def.id === targetId)?.color || 0x2dd4bf);
  const burst = new THREE.Group();
  burst.position.copy(target.position);
  for (let i = 0; i < 14; i += 1) {
    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.014 + Math.random() * 0.01, 8, 6),
      new THREE.MeshBasicMaterial({ color: burstColor, transparent: true, opacity: 0.82 }),
    );
    particle.userData.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 0.014,
      0.012 + Math.random() * 0.02,
      (Math.random() - 0.5) * 0.014,
    );
    burst.add(particle);
  }
  burst.userData.life = 1.0;
  scene.add(burst);
  actionBursts.push(burst);

  if (action.id === "wipeTube") {
    scene.traverse((child) => {
      if (child.name === "soilSpot") child.visible = false;
    });
  }

  if (action.id === "runCycle") {
    const tank = targets.get("hldBasin");
    if (tank) tank.scale.setScalar(1.18);
  }
}

function updateToolSelection() {
  if (selectedToolGroup) {
    selectedToolGroup.scale.setScalar(1);
    selectedToolGroup = null;
  }
  for (const [id, tool] of tools) {
    const isSelected = id === selectedTool;
    tool.position.y = toolDefs.find((def) => def.id === id).pos[1] + (isSelected ? 0.09 : 0);
    tool.rotation.y = isSelected ? Math.sin(performance.now() * 0.006) * 0.05 : 0;
    if (isSelected) {
      tool.scale.setScalar(1.12);
      selectedToolGroup = tool;
    } else {
      tool.scale.setScalar(1);
    }
  }
  const name = selectedTool ? toolDefs.find((tool) => tool.id === selectedTool)?.name : "未选择工具";
  selectedToolEl.textContent = selectedTool ? `工具：${name}` : name;
  updateBoard();
}

function updateUI() {
  const step = steps[currentStep];
  const state = actionState.get(step.id);
  stepIndexEl.textContent = `步骤 ${currentStep + 1} / ${steps.length}`;
  stepTitleEl.textContent = step.title;
  stepTextEl.textContent = step.text;
  const doneCount = step.actions.filter((action) => state.get(action.id)).length;
  stepProgressEl.style.width = `${(doneCount / step.actions.length) * 100}%`;
  taskListEl.replaceChildren(
    ...step.actions.map((action) => {
      const item = document.createElement("li");
      item.textContent = action.label;
      if (state.get(action.id)) item.classList.add("done");
      return item;
    }),
  );
  prevBtn.disabled = currentStep === 0;
  nextBtn.disabled = !isStepComplete() || currentStep === steps.length - 1;
  nextBtn.textContent = currentStep === steps.length - 1 ? "已完成" : "下一步";
  updateScore();
}

function updateScore() {
  scoreValue.textContent = String(score);
}

function say(message, mode = "") {
  feedbackEl.textContent = message;
  feedbackEl.className = `feedback ${mode}`.trim();
}

function warn(message) {
  say(message, "bad");
}

function updateBoard() {
  const ctx = board.canvas.getContext("2d");
  const width = board.canvas.width;
  const height = board.canvas.height;
  ctx.clearRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgba(9, 31, 39, 0.96)");
  gradient.addColorStop(1, "rgba(5, 13, 18, 0.93)");
  roundRect(ctx, 18, 18, width - 36, height - 36, 34, gradient, "rgba(169, 230, 242, 0.35)");

  ctx.fillStyle = "#2dd4bf";
  ctx.font = '700 34px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`步骤 ${currentStep + 1}/${steps.length}`, 64, 72);

  ctx.fillStyle = "#eef7fb";
  ctx.font = '800 58px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(steps[currentStep].title, 64, 143);

  ctx.font = '400 31px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = "#d5e4e8";
  drawWrappedText(ctx, steps[currentStep].text, 64, 198, 890, 44, 3);

  const state = actionState.get(steps[currentStep].id);
  const done = steps[currentStep].actions.filter((action) => state?.get(action.id)).length;
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  roundRect(ctx, 64, 360, 640, 22, 12, "rgba(255,255,255,0.12)", null);
  roundRect(ctx, 64, 360, Math.max(24, (done / steps[currentStep].actions.length) * 640), 22, 12, "#2dd4bf", null);

  ctx.fillStyle = "#ffe9a4";
  ctx.font = '700 30px "PingFang SC", "Microsoft YaHei", sans-serif';
  const toolName = selectedTool ? toolDefs.find((tool) => tool.id === selectedTool)?.name : "未选择工具";
  ctx.fillText(`工具：${toolName}`, 64, 430);
  ctx.fillText(`评分：${score}`, 778, 430);
  board.texture.needsUpdate = true;
}

function roundRect(ctx, x, y, w, h, r, fillStyle, strokeStyle) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const chars = [...text];
  let line = "";
  let row = 0;
  for (const char of chars) {
    const test = line + char;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = char;
      row += 1;
      if (row >= maxLines) return;
    } else {
      line = test;
    }
  }
  if (line && row < maxLines) ctx.fillText(line, x, y + row * lineHeight);
}

function createTextSprite(text, width = 0.7, height = 0.2, color = 0xffffff) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(7, 17, 22, 0.78)";
  roundRect(ctx, 10, 28, 492, 96, 22, "rgba(7,17,22,0.78)", "rgba(169,230,242,0.25)");
  ctx.font = '700 46px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = `#${color.toString(16).padStart(6, "0")}`;
  ctx.fillText(text, 256, 78);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
  sprite.scale.set(width, height, 1);
  return sprite;
}

function onPointerMove(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
}

function onPointerDown(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(interactables, true)[0];
  if (hit) handlePick(hit.object);
}

function handleControllerSelect(controller) {
  tempMatrix.identity().extractRotation(controller.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
  const hit = raycaster.intersectObjects(interactables, true)[0];
  if (hit) handlePick(hit.object);
}

const tempMatrix = new THREE.Matrix4();

function updateHover() {
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(interactables, true)[0];
  const next = hit?.object || null;
  if (hovered === next) return;
  if (hovered?.material?.emissive) hovered.material.emissive.multiplyScalar(0.2);
  hovered = next;
  if (hovered?.material?.emissive) hovered.material.emissive.addScalar(0.12);
}

function animate(time) {
  controls.update();
  updateHover();

  for (const target of targets.values()) {
    if (!target.visible) continue;
    target.rotation.y += 0.018;
    const pulse = 1 + Math.sin(time * 0.006) * 0.08;
    target.scale.setScalar(pulse);
  }

  for (const [id, tool] of tools) {
    const baseY = toolDefs.find((def) => def.id === id).pos[1];
    if (id === selectedTool) tool.position.y = baseY + 0.08 + Math.sin(time * 0.006) * 0.018;
  }

  for (let i = actionBursts.length - 1; i >= 0; i -= 1) {
    const burst = actionBursts[i];
    burst.userData.life -= 0.018;
    burst.children.forEach((particle) => {
      particle.position.add(particle.userData.velocity);
      if (particle.material) particle.material.opacity = Math.max(0, burst.userData.life);
    });
    if (burst.userData.life <= 0) {
      scene.remove(burst);
      actionBursts.splice(i, 1);
    }
  }

  board.mesh.lookAt(camera.position.x, board.mesh.position.y, camera.position.z);
  renderer.render(scene, camera);
}

function resetTraining() {
  score = 100;
  selectedTool = null;
  actionState.clear();
  scene.traverse((child) => {
    if (child.name === "soilSpot") child.visible = true;
  });
  activateStep(0);
  say("训练已重置。按顺序完成每个发光目标即可。");
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
