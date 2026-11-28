// symbol, name, Z, molar mass, valence electrons, CPK colour, covalent radius (Å), Pauling electronegativity
export type El = { s: string; n: string; z: number; m: number; v: number; c: string; r: number; en: number }
const ROWS: [string, string, number, number, number, string, number, number][] = [
  ['H', 'Hydrogen', 1, 1.008, 1, '#ffffff', 0.31, 2.2], ['He', 'Helium', 2, 4.0026, 2, '#d9ffff', 0.28, 0],
  ['Li', 'Lithium', 3, 6.94, 1, '#cc80ff', 1.28, 0.98], ['Be', 'Beryllium', 4, 9.0122, 2, '#c2ff00', 0.96, 1.57],
  ['B', 'Boron', 5, 10.81, 3, '#ffb5b5', 0.84, 2.04], ['C', 'Carbon', 6, 12.011, 4, '#909090', 0.76, 2.55],
  ['N', 'Nitrogen', 7, 14.007, 5, '#3050f8', 0.71, 3.04], ['O', 'Oxygen', 8, 15.999, 6, '#ff3b30', 0.66, 3.44],
  ['F', 'Fluorine', 9, 18.998, 7, '#90e050', 0.57, 3.98], ['Ne', 'Neon', 10, 20.18, 8, '#b3e3f5', 0.58, 0],
  ['Na', 'Sodium', 11, 22.99, 1, '#ab5cf2', 1.66, 0.93], ['Mg', 'Magnesium', 12, 24.305, 2, '#8aff00', 1.41, 1.31],
  ['Al', 'Aluminium', 13, 26.982, 3, '#bfa6a6', 1.21, 1.61], ['Si', 'Silicon', 14, 28.085, 4, '#f0c8a0', 1.11, 1.9],
  ['P', 'Phosphorus', 15, 30.974, 5, '#ff8000', 1.07, 2.19], ['S', 'Sulfur', 16, 32.06, 6, '#ffff30', 1.05, 2.58],
  ['Cl', 'Chlorine', 17, 35.45, 7, '#1ff01f', 1.02, 3.16], ['Ar', 'Argon', 18, 39.948, 8, '#80d1e3', 1.06, 0],
  ['K', 'Potassium', 19, 39.098, 1, '#8f40d4', 2.03, 0.82], ['Ca', 'Calcium', 20, 40.078, 2, '#3dff00', 1.76, 1.0],
  ['Ti', 'Titanium', 22, 47.867, 4, '#bfc2c7', 1.6, 1.54], ['Cr', 'Chromium', 24, 51.996, 6, '#8a99c7', 1.39, 1.66], ['Mn', 'Manganese', 25, 54.938, 7, '#9c7ac7', 1.39, 1.55],
  ['Fe', 'Iron', 26, 55.845, 8, '#e06633', 1.32, 1.83], ['Co', 'Cobalt', 27, 58.933, 9, '#f090a0', 1.26, 1.88],
  ['Ni', 'Nickel', 28, 58.693, 10, '#50d050', 1.24, 1.91], ['Cu', 'Copper', 29, 63.546, 11, '#c88033', 1.32, 1.9],
  ['Zn', 'Zinc', 30, 65.38, 12, '#7d80b0', 1.22, 1.65], ['As', 'Arsenic', 33, 74.922, 5, '#bd80e3', 1.19, 2.18],
  ['Se', 'Selenium', 34, 78.971, 6, '#ffa100', 1.2, 2.55], ['Br', 'Bromine', 35, 79.904, 7, '#a62929', 1.2, 2.96],
  ['Kr', 'Krypton', 36, 83.798, 8, '#5cb8d1', 1.16, 3.0], ['Ag', 'Silver', 47, 107.87, 11, '#c0c0c0', 1.45, 1.93],
  ['Sn', 'Tin', 50, 118.71, 4, '#668080', 1.39, 1.96], ['I', 'Iodine', 53, 126.9, 7, '#940094', 1.39, 2.66],
  ['Xe', 'Xenon', 54, 131.29, 8, '#429eb0', 1.4, 2.6], ['Pt', 'Platinum', 78, 195.08, 10, '#d0d0e0', 1.36, 2.28],
  ['Hg', 'Mercury', 80, 200.59, 12, '#b8b8d0', 1.32, 2.0], ['Pb', 'Lead', 82, 207.2, 4, '#575961', 1.46, 2.33],
]
export const EL: Record<string, El> = Object.fromEntries(ROWS.map(([s, n, z, m, v, c, r, en]) => [s, { s, n, z, m, v, c, r, en }]))
export const BY_Z: Record<number, string> = Object.fromEntries(ROWS.map((r) => [r[2], r[0]]))
