const balanceEl = document.getElementById("balance");
const openedCountEl = document.getElementById("openedCount");
const inventoryCountEl = document.getElementById("inventoryCount");
const caseNameEl = document.getElementById("caseName");
const casePriceEl = document.getElementById("casePrice");
const keyPriceEl = document.getElementById("keyPrice");
const openBtn = document.getElementById("openBtn");
const autoBtn = document.getElementById("autoBtn");
const dropSlot = document.getElementById("dropSlot");
const dropMeta = document.getElementById("dropMeta");
const oddsList = document.getElementById("oddsList");
const inventoryGrid = document.getElementById("inventoryGrid");
const sellSelectedBtn = document.getElementById("sellSelected");
const sellAllBtn = document.getElementById("sellAll");
const itemTemplate = document.getElementById("itemTemplate");

const CASE = {
  name: "Recoil Dreams Case",
  casePrice: 2.49,
  keyPrice: 2.49,
  rarityTable: [
    { key: "consumer", label: "Consumer Grade", chance: 0.36, mult: [0.12, 0.65] },
    { key: "industrial", label: "Industrial Grade", chance: 0.26, mult: [0.45, 1.2] },
    { key: "mil-spec", label: "Mil-Spec", chance: 0.19, mult: [0.95, 3.2] },
    { key: "restricted", label: "Restricted", chance: 0.11, mult: [2.8, 9.5] },
    { key: "classified", label: "Classified", chance: 0.06, mult: [7, 24] },
    { key: "covert", label: "Covert", chance: 0.019, mult: [19, 120] },
    { key: "special", label: "Rare Special Item", chance: 0.001, mult: [140, 480] },
  ],
  pool: {
    consumer: [
      ["MP9", "Static Noise"],
      ["Nova", "Factory Dust"],
      ["MAC-10", "Night Filter"],
    ],
    industrial: [
      ["UMP-45", "Chrome Fibers"],
      ["P250", "Gray Mist"],
      ["XM1014", "Noir Mesh"],
    ],
    "mil-spec": [
      ["Galil AR", "Cracked Signal"],
      ["MP7", "Overclock"],
      ["Five-SeveN", "Echo Lines"],
    ],
    restricted: [
      ["AK-47", "Monochrome Pulse"],
      ["M4A1-S", "Last Broadcast"],
      ["USP-S", "Shadow Glyph"],
    ],
    classified: [
      ["AWP", "Dream Fracture"],
      ["Desert Eagle", "Abyss Crown"],
      ["FAMAS", "Nocturne"],
    ],
    covert: [
      ["AK-47", "Bloodline Core"],
      ["M4A4", "Terminal Fade"],
      ["AWP", "Bleak Horizon"],
    ],
    special: [
      ["★ Karambit", "Phantom Veil"],
      ["★ Butterfly Knife", "Midnight Echo"],
      ["★ Sport Gloves", "Bone White"],
    ],
  },
};

const WEARS = [
  { key: "Factory New", chance: 0.07, priceMult: 1.45 },
  { key: "Minimal Wear", chance: 0.21, priceMult: 1.15 },
  { key: "Field-Tested", chance: 0.38, priceMult: 1.0 },
  { key: "Well-Worn", chance: 0.22, priceMult: 0.82 },
  { key: "Battle-Scarred", chance: 0.12, priceMult: 0.68 },
];

const STATE = {
  balance: 145,
  opened: 0,
  inventory: [],
  lastDrop: null,
  autoOpening: false,
};

const rarityColors = {
  consumer: "#b6d1ff",
  industrial: "#7fb2ff",
  "mil-spec": "#5d69ff",
  restricted: "#994fff",
  classified: "#e84fd9",
  covert: "#ff5f5f",
  special: "#ffc14d",
};

init();

function init() {
  caseNameEl.textContent = CASE.name;
  casePriceEl.textContent = toMoney(CASE.casePrice);
  keyPriceEl.textContent = toMoney(CASE.keyPrice);

  renderOdds();
  renderStats();
  renderInventory();

  openBtn.addEventListener("click", () => openCase(1));
  autoBtn.addEventListener("click", () => openCase(10));
  sellSelectedBtn.addEventListener("click", sellSelected);
  sellAllBtn.addEventListener("click", sellAll);
}

function renderOdds() {
  oddsList.innerHTML = "";
  CASE.rarityTable.forEach((r) => {
    const li = document.createElement("li");
    li.textContent = `${r.label}: ${(r.chance * 100).toFixed(r.key === "special" ? 2 : 1)}%`;
    li.style.borderColor = rarityColors[r.key];
    li.style.color = rarityColors[r.key];
    oddsList.appendChild(li);
  });
}

function renderStats() {
  balanceEl.textContent = toMoney(STATE.balance);
  openedCountEl.textContent = String(STATE.opened);
  inventoryCountEl.textContent = String(STATE.inventory.length);
}

function openCase(times = 1) {
  if (STATE.autoOpening) return;

  const cost = (CASE.casePrice + CASE.keyPrice) * times;
  if (STATE.balance < cost) {
    flashDrop("Недостаточно баланса", "Попробуй продать скины из инвентаря.", "#ff7b7b");
    return;
  }

  STATE.autoOpening = true;
  openBtn.disabled = true;
  autoBtn.disabled = true;

  let count = 0;

  const step = () => {
    if (count >= times) {
      STATE.autoOpening = false;
      openBtn.disabled = false;
      autoBtn.disabled = false;
      renderStats();
      renderInventory();
      return;
    }

    STATE.balance -= CASE.casePrice + CASE.keyPrice;
    STATE.opened += 1;

    const item = rollItem();
    STATE.inventory.unshift(item);
    STATE.lastDrop = item;
    showDrop(item);

    count += 1;
    const delay = times > 1 ? 180 : 420;
    setTimeout(step, delay);
  };

  step();
}

function rollItem() {
  const rarity = weightedPick(CASE.rarityTable, "chance");
  const wear = weightedPick(WEARS, "chance");
  const [weapon, skin] = pickRandom(CASE.pool[rarity.key]);
  const base = randRange(rarity.mult[0], rarity.mult[1]);
  const statTrak = Math.random() < 0.09;
  const rareFloatBonus = 1 + Math.max(0, (0.03 - Math.random()) * 8);

  let price = base * wear.priceMult * rareFloatBonus;
  if (statTrak) price *= 1.65;

  return {
    id: crypto.randomUUID(),
    rarity: rarity.key,
    rarityLabel: rarity.label,
    weapon,
    skin,
    wear: wear.key,
    statTrak,
    price: Number(price.toFixed(2)),
    createdAt: Date.now(),
  };
}

function showDrop(item) {
  const st = item.statTrak ? "StatTrak™ " : "";
  dropSlot.className = `drop-slot rarity-${item.rarity}`;
  dropSlot.textContent = `${st}${item.weapon} | ${item.skin}`;
  dropSlot.style.color = rarityColors[item.rarity];
  dropMeta.textContent = `${item.rarityLabel} • ${item.wear} • ${toMoney(item.price)}`;

  renderStats();
}

function renderInventory() {
  inventoryGrid.innerHTML = "";

  if (!STATE.inventory.length) {
    const empty = document.createElement("p");
    empty.textContent = "Инвентарь пуст. Пора открыть первый кейс.";
    empty.style.color = "#9eadc2";
    inventoryGrid.appendChild(empty);
    return;
  }

  for (const item of STATE.inventory) {
    const fragment = itemTemplate.content.cloneNode(true);
    const card = fragment.querySelector(".item-card");
    const checkbox = fragment.querySelector(".pick");
    const weaponEl = fragment.querySelector(".weapon");
    const skinEl = fragment.querySelector(".skin");
    const wearEl = fragment.querySelector(".wear");
    const priceEl = fragment.querySelector(".price");

    card.classList.add(`rarity-${item.rarity}`);
    checkbox.dataset.id = item.id;

    weaponEl.textContent = `${item.statTrak ? "StatTrak™ " : ""}${item.weapon}`;
    skinEl.textContent = `| ${item.skin}`;
    wearEl.textContent = `${item.rarityLabel} • ${item.wear}`;
    priceEl.textContent = toMoney(item.price);

    inventoryGrid.appendChild(fragment);
  }
}

function sellSelected() {
  const selectedIds = new Set(
    [...inventoryGrid.querySelectorAll(".pick:checked")].map((node) => node.dataset.id),
  );

  if (!selectedIds.size) {
    flashDrop("Ничего не выбрано", "Отметь предметы галочками для продажи.", "#ffd57f");
    return;
  }

  let total = 0;
  STATE.inventory = STATE.inventory.filter((item) => {
    if (!selectedIds.has(item.id)) return true;
    total += item.price;
    return false;
  });

  STATE.balance += total;
  renderStats();
  renderInventory();
  flashDrop("Продано", `Получено ${toMoney(total)}`, "#7fe3aa");
}

function sellAll() {
  if (!STATE.inventory.length) {
    flashDrop("Инвентарь пуст", "Тебе нечего продавать.", "#ffd57f");
    return;
  }

  const total = STATE.inventory.reduce((sum, i) => sum + i.price, 0);
  STATE.inventory = [];
  STATE.balance += total;

  renderStats();
  renderInventory();
  flashDrop("Продано всё", `Баланс пополнен на ${toMoney(total)}`, "#7fe3aa");
}

function flashDrop(title, desc, color = "#fff") {
  dropSlot.className = "drop-slot";
  dropSlot.textContent = title;
  dropSlot.style.color = color;
  dropMeta.textContent = desc;
}

function weightedPick(list, weightField) {
  const total = list.reduce((sum, it) => sum + it[weightField], 0);
  let r = Math.random() * total;
  for (const item of list) {
    r -= item[weightField];
    if (r <= 0) return item;
  }
  return list[list.length - 1];
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min, max) {
  return Math.random() * (max - min) + min;
}

function toMoney(value) {
  return `$${value.toFixed(2)}`;
}
