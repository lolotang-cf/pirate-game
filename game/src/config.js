// Config for Saltwind Seas — an original pirate game. All tuning in one place.
export const CONFIG = {
  worldWidth: 4200, worldHeight: 3200,
  viewWidth: 1280, viewHeight: 800,
  winGold: 10000, treasuresToWin: 5,
  playerStart: { x: 600, y: 1600, angle: -Math.PI / 2 },
  ship: { maxSpeed: 165, accel: 55, turnRate: 1.55, hull: 100, drag: 0.35 },
  cannon: { range: 340, cooldown: 0.55, ballSpeed: 520, damage: 9, spread: 0.16 },
  enemy: { count: 4, hull: 55, speed: 120, damage: 6, sight: 520, reward: 220 },
  king: { hull: 220, speed: 135, damage: 10, reward: 1500 },
  wind: { baseSpeed: 1, changeEvery: 14, gust: 0.45 },
  cargo: { rum: 12, spice: 28, silk: 45 },
  prices: { rum: 14, spice: 32, silk: 52, repair: 2, crew: 25, cannon: 350, hull: 400, sail: 300 },
  ports: [
    { name: 'Saltwind Port', x: 620, y: 1580, color: '#e8b34b' },
    { name: 'Coral Haven', x: 3300, y: 700, color: '#7fd4c1' },
    { name: 'Blackrock Anchorage', x: 3450, y: 2500, color: '#c98a6b' },
  ],
  islands: [
    { name: 'Gull Rock', x: 1300, y: 900, r: 150 },
    { name: 'Turtle Cay', x: 2200, y: 1900, r: 190 },
    { name: 'Skull Shoal', x: 2900, y: 1500, r: 130 },
    { name: 'Palm Reef', x: 1150, y: 2500, r: 170 },
    { name: 'Widow Isle', x: 2100, y: 600, r: 140 },
    { name: 'Fog Bank', x: 3700, y: 1650, r: 120 },
  ],
};
export const WIN_TEXT = 'Recover all 5 buried treasures and sink the Pirate King, or amass 10,000 gold.';
export const SHIP_NAMES = ['The Gilded Gull', 'Sea Widow', 'Black Eel', 'Storm Crow'];
export const KING_NAME = 'Captain Morvain, the Pirate King';
