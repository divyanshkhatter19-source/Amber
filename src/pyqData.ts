// PYQ-style practice for every chapter (about ten each): written in the pattern of JEE Main, JEE Advanced, NEET-UG and CBSE board
// questions. They are inspired by past papers, not copied from them, so no year is claimed.
export type Pyq = { tag: string; ch?: string; q: string; o: string[]; ok: number; ex: string }

const BASE: Record<string, Pyq[]> = {
  mole: [
    { tag: 'JEE Main style', q: 'How many moles of O₂ are needed to burn 1 mol of propane, C₃H₈, completely?', o: ['3', '4', '5', '7'], ok: 2, ex: 'C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. Count oxygen atoms on the right: 3×2 + 4×1 = 10, so 5 O₂.' },
    { tag: 'NEET style', q: 'The number of molecules in 4.4 g of CO₂ (M = 44 g mol⁻¹) is', o: ['6.022 × 10²³', '6.022 × 10²²', '3.011 × 10²³', '1.204 × 10²³'], ok: 1, ex: '4.4 / 44 = 0.1 mol, and 0.1 × 6.022 × 10²³ = 6.022 × 10²².' },
    { tag: 'CBSE style', q: '2 g of H₂ reacts with 32 g of O₂ to form water. Which is the limiting reagent?', o: ['H₂', 'O₂', 'Neither', 'Both run out together'], ok: 0, ex: '2H₂ + O₂ → 2H₂O. 1 mol H₂ needs only 0.5 mol O₂, but 1 mol O₂ is present, so H₂ runs out first.' },
  ],
  orbitals: [
    { tag: 'JEE Main style', q: 'How many radial nodes does a 3p orbital have?', o: ['0', '1', '2', '3'], ok: 1, ex: 'Radial nodes = n − l − 1 = 3 − 1 − 1 = 1.' },
    { tag: 'NEET style', q: 'Which set of quantum numbers is NOT allowed?', o: ['n = 2, l = 1, m = 0', 'n = 3, l = 2, m = −2', 'n = 2, l = 2, m = 1', 'n = 4, l = 0, m = 0'], ok: 2, ex: 'l can only go up to n − 1. For n = 2, l = 2 is impossible.' },
    { tag: 'JEE Main style', q: 'The ground-state configuration of chromium (Z = 24) is', o: ['[Ar] 3d⁴ 4s²', '[Ar] 3d⁵ 4s¹', '[Ar] 3d⁶', '[Ar] 3d³ 4s² 4p¹'], ok: 1, ex: 'One 4s electron moves to 3d to give a half-filled 3d⁵ set, which is extra stable (exchange energy).' },
  ],
  periodic: [
    { tag: 'NEET style', q: 'Which has the highest first ionisation enthalpy?', o: ['B', 'C', 'N', 'O'], ok: 2, ex: 'N has a half-filled 2p³ set. O is lower because its fourth 2p electron is paired and repelled.' },
    { tag: 'JEE Main style', q: 'The correct order of atomic radius is', o: ['F < O < N < C', 'C < N < O < F', 'O < F < N < C', 'N < C < F < O'], ok: 0, ex: 'Across a period the nuclear charge rises while the shell stays the same, so atoms shrink: C > N > O > F.' },
    { tag: 'CBSE style', q: 'Which element has the most negative electron gain enthalpy?', o: ['F', 'Cl', 'Br', 'I'], ok: 1, ex: 'Chlorine. Fluorine is so small that an incoming electron is repelled by the crowded 2p shell.' },
  ],
  bond: [
    { tag: 'JEE Main style', q: 'What is the shape of XeF₄?', o: ['Tetrahedral', 'Square planar', 'See-saw', 'Octahedral'], ok: 1, ex: '4 bond pairs + 2 lone pairs = 6 pairs, octahedral arrangement. The lone pairs sit opposite each other, leaving a square plane.' },
    { tag: 'NEET style', q: 'The hybridisation of sulphur in SF₆ is', o: ['sp³', 'sp³d', 'sp³d²', 'dsp²'], ok: 2, ex: 'Six bond pairs and no lone pairs need six hybrid orbitals: sp³d², octahedral.' },
    { tag: 'JEE Main style', q: 'Which molecule has zero dipole moment?', o: ['NH₃', 'H₂O', 'CO₂', 'SO₂'], ok: 2, ex: 'CO₂ is linear, so the two C=O dipoles point opposite ways and cancel. The others are bent or pyramidal.' },
  ],
  entropy: [
    { tag: 'JEE Main style', q: 'For a reaction, ΔH = +30 kJ mol⁻¹ and ΔS = +100 J K⁻¹ mol⁻¹. It becomes spontaneous above', o: ['30 K', '300 K', '3000 K', 'It is never spontaneous'], ok: 1, ex: 'ΔG = 0 at T = ΔH / ΔS = 30 000 / 100 = 300 K. Above that, −TΔS wins and ΔG < 0.' },
    { tag: 'NEET style', q: 'Which process has ΔS < 0?', o: ['Ice melting', 'Water evaporating', 'N₂(g) + 3H₂(g) → 2NH₃(g)', 'NaCl dissolving in water'], ok: 2, ex: '4 mol of gas become 2 mol of gas, so there are fewer ways to arrange the particles.' },
    { tag: 'CBSE style', q: 'For a spontaneous change in an isolated system,', o: ['ΔS = 0', 'ΔS > 0', 'ΔS < 0', 'ΔH < 0'], ok: 1, ex: 'An isolated system exchanges no heat, so the second law alone decides: its entropy must increase.' },
  ],
  equil: [
    { tag: 'JEE Main style', q: 'For N₂ + 3H₂ ⇌ 2NH₃, Kp = Kc(RT)^Δn. What is Δn?', o: ['−2', '+2', '−1', '0'], ok: 0, ex: 'Δn = moles of gaseous products − reactants = 2 − 4 = −2.' },
    { tag: 'NEET style', q: 'For an exothermic equilibrium, raising the temperature', o: ['increases K', 'decreases K', 'leaves K unchanged', 'makes K zero'], ok: 1, ex: 'Heat acts like a product. Adding heat pushes the equilibrium backward, so K falls.' },
    { tag: 'CBSE style', q: 'An inert gas is added at constant volume to PCl₅ ⇌ PCl₃ + Cl₂. The equilibrium', o: ['shifts forward', 'shifts backward', 'does not shift', 'has a larger K'], ok: 2, ex: 'At constant volume the partial pressures of the reacting gases do not change, so nothing shifts.' },
  ],
  redox: [
    { tag: 'JEE Main style', q: 'The oxidation state of Cr in K₂Cr₂O₇ is', o: ['+3', '+6', '+7', '+12'], ok: 1, ex: '2(+1) + 2x + 7(−2) = 0, so 2x = 12 and x = +6.' },
    { tag: 'NEET style', q: 'The oxidation number of S in H₂SO₅ (which has one O–O peroxide bond) is', o: ['+5', '+6', '+7', '+8'], ok: 1, ex: 'Two O are peroxide (−1 each): 2(+1) + x + 3(−2) + 2(−1) = 0, so x = +6, not +8.' },
    { tag: 'CBSE style', q: 'In 2Cu⁺ → Cu²⁺ + Cu, copper undergoes', o: ['oxidation only', 'reduction only', 'disproportionation', 'no redox change'], ok: 2, ex: 'The same species is oxidised (+1 → +2) and reduced (+1 → 0) at once.' },
  ],
  arrows: [
    { tag: 'JEE Main style', ch: 'Class 11 · Ch 8', q: 'Which carbocation is the most stable?', o: ['CH₃⁺', 'CH₃CH₂⁺', '(CH₃)₂CH⁺', '(CH₃)₃C⁺'], ok: 3, ex: 'Three methyl groups donate electrons by the inductive effect and by nine hyperconjugative C–H bonds.' },
    { tag: 'NEET style', ch: 'Class 11 · Ch 8', q: 'The allyl cation, CH₂=CH–CH₂⁺, is unusually stable because of', o: ['the inductive effect', 'resonance', 'hyperconjugation only', 'the electromeric effect'], ok: 1, ex: 'The positive charge is spread over both end carbons by resonance with the C=C π bond.' },
    { tag: 'JEE Main style', ch: 'Class 12 · Ch 6', q: '(R)-2-bromobutane reacts with OH⁻ by SN2. The product is', o: ['(R)-butan-2-ol', '(S)-butan-2-ol', 'a racemic mixture', 'but-2-ene only'], ok: 1, ex: 'SN2 attacks from the back and inverts the carbon (Walden inversion), so R becomes S here.' },
    { tag: 'NEET style', ch: 'Class 12 · Ch 6', q: 'Which reacts fastest by the SN1 mechanism?', o: ['CH₃Br', 'CH₃CH₂Br', '(CH₃)₂CHBr', '(CH₃)₃CBr'], ok: 3, ex: 'SN1 goes through a carbocation, and the tertiary carbocation is the most stable.' },
  ],
  hydro: [
    { tag: 'NEET style', q: 'The most stable conformation of n-butane is', o: ['fully eclipsed', 'gauche', 'anti', 'partially eclipsed'], ok: 2, ex: 'In the anti form the two CH₃ groups are 180° apart, so there is no torsional or steric strain.' },
    { tag: 'JEE Main style', q: 'HBr adds to propene (no peroxide). The major product is', o: ['1-bromopropane', '2-bromopropane', '1,2-dibromopropane', 'propane'], ok: 1, ex: 'Markovnikov: H⁺ adds to give the more stable secondary carbocation, which Br⁻ then attacks.' },
    { tag: 'CBSE style', q: 'In the staggered conformation of ethane, the dihedral angle between the nearest C–H bonds is', o: ['0°', '60°', '120°', '180°'], ok: 1, ex: 'Looking down the C–C bond (Newman), the front and back hydrogens sit halfway between each other: 60°.' },
  ],
  solutions: [
    { tag: 'JEE Main style', q: 'The van ’t Hoff factor of K₄[Fe(CN)₆], assuming complete dissociation, is', o: ['4', '5', '6', '10'], ok: 1, ex: 'It splits into 4 K⁺ and 1 [Fe(CN)₆]⁴⁻: 5 particles.' },
    { tag: 'NEET style', q: 'A mixture of chloroform and acetone shows', o: ['positive deviation', 'negative deviation', 'ideal behaviour', 'no vapour pressure'], ok: 1, ex: 'New hydrogen bonds form between CHCl₃ and acetone, so fewer molecules escape: negative deviation.' },
    { tag: 'CBSE style', q: 'Which colligative property is preferred to find the molar mass of a protein?', o: ['Relative lowering of vapour pressure', 'Boiling-point elevation', 'Freezing-point depression', 'Osmotic pressure'], ok: 3, ex: 'Osmotic pressure is large enough to measure even at the tiny molar concentrations of proteins, and works at room temperature.' },
  ],
  electro: [
    { tag: 'JEE Main style', q: 'E°(Zn²⁺/Zn) = −0.76 V and E°(Cu²⁺/Cu) = +0.34 V. E°cell for the Daniell cell is', o: ['0.42 V', '1.10 V', '−1.10 V', '0.34 V'], ok: 1, ex: 'E°cell = E°cathode − E°anode = 0.34 − (−0.76) = 1.10 V.' },
    { tag: 'NEET style', q: 'In a galvanic cell, electrons flow through the external wire from', o: ['cathode to anode', 'anode to cathode', 'salt bridge to anode', 'they do not flow'], ok: 1, ex: 'Oxidation at the anode releases electrons, which travel through the wire to the cathode.' },
    { tag: 'JEE Main style', q: 'Which relation links ΔG° and E°cell?', o: ['ΔG° = nFE°', 'ΔG° = −nFE°', 'ΔG° = −RT/nF', 'ΔG° = E°/nF'], ok: 1, ex: 'ΔG° = −nFE°cell. A positive E°cell means ΔG° < 0: a spontaneous cell.' },
  ],
  kinetics: [
    { tag: 'NEET style', q: 'A first-order reaction has t½ = 10 min. How long does 75% completion take?', o: ['15 min', '20 min', '30 min', '40 min'], ok: 1, ex: '75% done means 25% left = two half-lives: 2 × 10 = 20 min.' },
    { tag: 'JEE Main style', q: 'The unit of the rate constant for a second-order reaction is', o: ['s⁻¹', 'mol L⁻¹ s⁻¹', 'L mol⁻¹ s⁻¹', 'L² mol⁻² s⁻¹'], ok: 2, ex: 'For order n, units are (mol L⁻¹)^(1−n) s⁻¹. With n = 2: L mol⁻¹ s⁻¹.' },
    { tag: 'JEE Main style', q: 'Rate = k[A]²[B]. If [A] is doubled and [B] is halved, the rate becomes', o: ['the same', '2 times', '4 times', '8 times'], ok: 1, ex: '2² × ½ = 2. The rate doubles.' },
  ],
  dblock: [
    { tag: 'NEET style', q: 'Which ion is colourless in aqueous solution?', o: ['Ti³⁺', 'Cu²⁺', 'Sc³⁺', 'Fe³⁺'], ok: 2, ex: 'Sc³⁺ is 3d⁰. With no d electrons there is no d–d transition to absorb visible light.' },
    { tag: 'JEE Main style', q: 'The spin-only magnetic moment of Fe³⁺ (3d⁵) is about', o: ['3.87 BM', '4.90 BM', '5.92 BM', '1.73 BM'], ok: 2, ex: 'Five unpaired electrons: μ = √(n(n+2)) = √35 ≈ 5.92 BM.' },
    { tag: 'CBSE style', q: 'The lanthanoid contraction is mainly caused by', o: ['poor shielding by 4f electrons', 'rising number of shells', 'loss of 6s electrons', 'strong d-orbital shielding'], ok: 0, ex: '4f electrons shield each other poorly, so the growing nuclear charge pulls the atoms steadily smaller.' },
  ],
  complex: [
    { tag: 'JEE Main style', q: 'In [Co(en)₂Cl₂]⁺, the coordination number and oxidation state of Co are', o: ['4 and +2', '6 and +3', '6 and +1', '4 and +3'], ok: 1, ex: 'Each en binds twice (4) plus 2 Cl⁻ = 6. Charge: x + 0 − 2 = +1, so x = +3.' },
    { tag: 'NEET style', q: 'Which is an inner-orbital (low-spin) complex?', o: ['[CoF₆]³⁻', '[Co(NH₃)₆]³⁺', '[MnCl₄]²⁻', '[Fe(H₂O)₆]²⁺'], ok: 1, ex: 'NH₃ is a strong enough field ligand for Co³⁺ to pair its electrons and use inner 3d orbitals: d²sp³.' },
    { tag: 'CBSE style', q: 'The IUPAC name of K₄[Fe(CN)₆] is', o: ['potassium hexacyanoferrate(III)', 'potassium hexacyanidoferrate(II)', 'potassium ferrocyanide(IV)', 'hexacyanidoiron(II) potassium'], ok: 1, ex: 'Cyanide as a ligand is "cyanido", the anionic complex ends in "-ate", and Fe is +2.' },
  ],
  alcohols: [
    { tag: 'NEET style', q: 'Which is the strongest acid?', o: ['Phenol', 'p-Nitrophenol', 'p-Cresol', 'Ethanol'], ok: 1, ex: 'The –NO₂ group pulls charge out of the phenoxide ion by resonance, stabilising it the most.' },
    { tag: 'CBSE style', q: 'Which alcohol turns Lucas reagent cloudy immediately?', o: ['Butan-1-ol', 'Butan-2-ol', '2-Methylpropan-2-ol', 'Methanol'], ok: 2, ex: 'It is tertiary, and tertiary alcohols form a carbocation and the insoluble chloride fastest.' },
    { tag: 'JEE Main style', q: 'Phenol with bromine water gives', o: ['o-bromophenol', 'p-bromophenol', '2,4,6-tribromophenol', 'no reaction'], ok: 2, ex: 'The –OH group activates the ring so strongly that all three ortho and para positions are brominated: a white precipitate.' },
  ],
  carbonyl: [
    { tag: 'CBSE style', q: 'Which compound gives a positive iodoform test?', o: ['Propanal', 'Pentan-3-one', 'Propanone', 'Benzaldehyde'], ok: 2, ex: 'Propanone has a CH₃–C=O group, which the iodoform test needs.' },
    { tag: 'NEET style', q: 'Which compound reduces Tollens’ reagent?', o: ['Acetone', 'Ethanal', 'Acetophenone', 'Benzophenone'], ok: 1, ex: 'Aldehydes are easily oxidised and give a silver mirror. Ketones are not.' },
    { tag: 'JEE Main style', q: 'Which is the strongest acid?', o: ['CH₃COOH', 'ClCH₂COOH', 'Cl₂CHCOOH', 'Cl₃CCOOH'], ok: 3, ex: 'Each Cl pulls electron density away and stabilises the carboxylate; three Cl atoms do it the most.' },
  ],
  amines: [
    { tag: 'NEET style', q: 'Which is the most basic in water?', o: ['NH₃', 'CH₃NH₂', '(CH₃)₂NH', '(CH₃)₃N'], ok: 2, ex: 'The secondary amine has the best balance of electron donation by alkyl groups and solvation of its ion by water.' },
    { tag: 'CBSE style', q: 'Hinsberg’s reagent is', o: ['benzoyl chloride', 'benzenesulphonyl chloride', 'acetyl chloride', 'nitrous acid'], ok: 1, ex: 'C₆H₅SO₂Cl tells primary, secondary and tertiary amines apart by their products’ solubility in alkali.' },
    { tag: 'JEE Main style', q: 'Aniline is a weaker base than methylamine because', o: ['N in aniline is sp³', 'the lone pair is delocalised into the ring', 'aniline is not soluble at all', 'methylamine is aromatic'], ok: 1, ex: 'Resonance spreads aniline’s nitrogen lone pair over the benzene ring, so it is less available for H⁺.' },
  ],
  bio: [
    { tag: 'NEET style', q: 'Amino acids in a protein are joined by', o: ['glycosidic bonds', 'peptide bonds', 'phosphodiester bonds', 'hydrogen bonds only'], ok: 1, ex: 'The –COOH of one amino acid and the –NH₂ of the next form an amide (–CO–NH–) link.' },
    { tag: 'CBSE style', q: 'Which is NOT a reducing sugar?', o: ['Glucose', 'Fructose', 'Maltose', 'Sucrose'], ok: 3, ex: 'In sucrose both anomeric carbons are tied up in the glycosidic bond, so there is no free carbonyl to reduce Tollens’ or Fehling’s.' },
    { tag: 'JEE Main style', q: 'Which amino acid is optically inactive?', o: ['Alanine', 'Glycine', 'Valine', 'Serine'], ok: 1, ex: 'Glycine’s α-carbon carries two hydrogens, so it is not a chiral centre.' },
  ],
}

const JM = 'JEE Main style', JA = 'JEE Advanced style', NT = 'NEET style', CB = 'CBSE style'
export const MORE: Record<string, Pyq[]> = {
  mole: [
    { tag: JM, q: '4 g of NaOH (M = 40 g mol⁻¹) is dissolved to make 250 mL of solution. Its molarity is', o: ['0.1 M', '0.2 M', '0.4 M', '1.0 M'], ok: 2, ex: '4 / 40 = 0.1 mol in 0.25 L, so 0.1 / 0.25 = 0.4 M.' },
    { tag: NT, q: 'A compound contains 40% C, 6.7% H and 53.3% O by mass. Its empirical formula is', o: ['CHO', 'CH₂O', 'CH₃O', 'C₂H₄O'], ok: 1, ex: 'Divide by atomic mass: C 3.33, H 6.7, O 3.33. The ratio is 1 : 2 : 1, so CH₂O.' },
    { tag: CB, q: 'The mass of 0.5 mol of H₂SO₄ (M = 98 g mol⁻¹) is', o: ['24.5 g', '49 g', '98 g', '196 g'], ok: 1, ex: 'Mass = moles × molar mass = 0.5 × 98 = 49 g.' },
    { tag: JM, q: 'How many atoms are there in 0.5 mol of NH₃?', o: ['3.011 × 10²³', '6.022 × 10²³', '1.204 × 10²⁴', '2.409 × 10²⁴'], ok: 2, ex: 'Each NH₃ has 4 atoms, so 0.5 × 4 = 2 mol of atoms = 2 × 6.022 × 10²³ = 1.204 × 10²⁴.' },
    { tag: NT, q: '18 g of glucose (M = 180 g mol⁻¹) is dissolved in 500 g of water. The molality is', o: ['0.1 m', '0.2 m', '0.36 m', '1.0 m'], ok: 1, ex: 'Molality = mol solute / kg solvent = 0.1 / 0.5 = 0.2 m.' },
    { tag: CB, q: 'The mass percentage of oxygen in water is about', o: ['11.1%', '50%', '66.7%', '88.9%'], ok: 3, ex: '16 / 18 × 100 = 88.9%. Oxygen is one atom out of three but most of the mass.' },
    { tag: JM, q: 'Which sample contains the most molecules?', o: ['1 g of H₂', '1 g of O₂', '1 g of N₂', '1 g of CO₂'], ok: 0, ex: 'The same mass of the lightest gas has the most moles: 1 g of H₂ is 0.5 mol.' },
  ],
  orbitals: [
    { tag: CB, q: 'The maximum number of electrons in the shell with n = 3 is', o: ['8', '9', '18', '32'], ok: 2, ex: 'A shell holds 2n² electrons: 2 × 3² = 18.' },
    { tag: NT, q: 'How many angular nodes does a d orbital have?', o: ['0', '1', '2', '3'], ok: 2, ex: 'Angular nodes = l, and l = 2 for d orbitals.' },
    { tag: JM, q: 'If the velocity of an electron is doubled, its de Broglie wavelength becomes', o: ['double', 'half', 'four times', 'unchanged'], ok: 1, ex: 'λ = h / mv, so λ is inversely proportional to v.' },
    { tag: NT, q: 'The total number of nodes in a 4s orbital is', o: ['2', '3', '4', '0'], ok: 1, ex: 'Total nodes = n − 1 = 3. For s orbitals (l = 0) all of them are radial.' },
    { tag: JM, q: 'The energy of the electron in the n = 2 level of hydrogen is', o: ['−13.6 eV', '−6.8 eV', '−3.4 eV', '−1.51 eV'], ok: 2, ex: 'Eₙ = −13.6 / n² eV = −13.6 / 4 = −3.4 eV.' },
    { tag: CB, q: 'How many unpaired electrons does a nitrogen atom (Z = 7) have?', o: ['1', '2', '3', '5'], ok: 2, ex: '1s² 2s² 2p³. By Hund’s rule the three 2p electrons sit in separate orbitals.' },
    { tag: JA, q: 'Which pair of orbitals has the same total number of nodes?', o: ['2s and 2p', '3p and 3d', '2p and 3s', '3s and 4p'], ok: 1, ex: 'Total nodes = n − 1, so any two orbitals with the same n match: 3p and 3d both have 2.' },
  ],
  periodic: [
    { tag: JM, q: 'The element with atomic number 117 belongs to group', o: ['15', '16', '17', '18'], ok: 2, ex: 'Its configuration ends in 7s² 7p⁵, like the halogens.' },
    { tag: NT, q: 'Which oxide is amphoteric?', o: ['Na₂O', 'Al₂O₃', 'SO₂', 'CaO'], ok: 1, ex: 'Al₂O₃ reacts with both acids and bases. Na₂O and CaO are basic, SO₂ is acidic.' },
    { tag: CB, q: 'Which pair shows a diagonal relationship?', o: ['Li and Mg', 'Li and Na', 'Be and Mg', 'B and Al'], ok: 0, ex: 'Li and Mg sit diagonally and have similar size and polarising power.' },
    { tag: JM, q: 'Boron has a lower first ionisation enthalpy than beryllium because', o: ['boron is larger', 'boron loses a 2p electron, which is higher in energy and better shielded', 'beryllium has a half-filled shell', 'boron has fewer protons'], ok: 1, ex: 'Be loses a 2s electron; B loses a 2p electron, which is easier to remove.' },
    { tag: NT, q: 'Which ion is the largest?', o: ['N³⁻', 'O²⁻', 'F⁻', 'Na⁺'], ok: 0, ex: 'All have 10 electrons. N³⁻ has the fewest protons holding them, so it is the biggest.' },
    { tag: CB, q: 'Which period of the periodic table contains 32 elements?', o: ['3rd', '4th', '5th', '6th'], ok: 3, ex: 'The 6th period fills 6s, 4f, 5d and 6p: 2 + 14 + 10 + 6 = 32.' },
    { tag: JM, q: 'Which order of electronegativity is correct?', o: ['C > N > O > F', 'F > O > N > C', 'O > F > N > C', 'N > O > F > C'], ok: 1, ex: 'Across period 2 electronegativity rises, so F is highest and C is lowest.' },
  ],
  bond: [
    { tag: NT, q: 'The bond order of O₂ is', o: ['1', '1.5', '2', '2.5'], ok: 2, ex: 'By MOT: (10 bonding − 6 antibonding) / 2 = 2.' },
    { tag: JM, q: 'Which molecule is paramagnetic?', o: ['N₂', 'O₂', 'F₂', 'H₂'], ok: 1, ex: 'O₂ has two unpaired electrons in its π* orbitals.' },
    { tag: JM, q: 'The shape of ClF₃ is', o: ['trigonal planar', 'trigonal pyramidal', 'T-shaped', 'see-saw'], ok: 2, ex: '3 bond pairs + 2 lone pairs: trigonal bipyramidal arrangement with lone pairs equatorial, leaving a T.' },
    { tag: CB, q: 'The hybridisation of each carbon in ethyne, HC≡CH, is', o: ['sp', 'sp²', 'sp³', 'dsp²'], ok: 0, ex: 'Each carbon forms two σ bonds and two π bonds, so it uses two hybrid orbitals: sp, linear.' },
    { tag: NT, q: 'Which order of bond angle is correct?', o: ['H₂O > NH₃ > CH₄', 'CH₄ > NH₃ > H₂O', 'NH₃ > CH₄ > H₂O', 'CH₄ = NH₃ = H₂O'], ok: 1, ex: 'More lone pairs squeeze harder: 109.5° > 107° > 104.5°.' },
    { tag: JA, q: 'The bond order of the superoxide ion, O₂⁻, is', o: ['1', '1.5', '2', '2.5'], ok: 1, ex: 'One more electron than O₂ goes into a π* orbital: (10 − 7) / 2 = 1.5.' },
    { tag: JM, q: 'Which has the shortest carbon–carbon bond?', o: ['Ethane', 'Ethene', 'Ethyne', 'Benzene'], ok: 2, ex: 'A triple bond with sp carbons (50% s character) is the shortest.' },
  ],
  entropy: [
    { tag: JM, q: 'A gas expands from 1 L to 5 L against a constant external pressure of 1 bar. The work done on the gas is', o: ['−400 J', '+400 J', '−4 J', '0'], ok: 0, ex: 'w = −p ΔV = −1 bar × 4 L = −4 L bar = −400 J (1 L bar = 100 J).' },
    { tag: NT, q: 'An ideal gas expands freely into a vacuum. The work done is', o: ['positive', 'negative', 'zero', 'equal to ΔH'], ok: 2, ex: 'There is no external pressure to push against, so w = 0.' },
    { tag: CB, q: 'Which of these is a state function?', o: ['Work', 'Heat', 'Enthalpy', 'Path length'], ok: 2, ex: 'Enthalpy depends only on the state, not on how the system got there.' },
    { tag: JM, q: 'For N₂(g) + 3H₂(g) → 2NH₃(g), the relation between ΔH and ΔU is', o: ['ΔH = ΔU', 'ΔH = ΔU + 2RT', 'ΔH = ΔU − 2RT', 'ΔH = ΔU − RT'], ok: 2, ex: 'ΔH = ΔU + Δn(g)RT, and Δn(g) = 2 − 4 = −2.' },
    { tag: NT, q: 'At equilibrium, ΔG is', o: ['negative', 'positive', 'zero', 'equal to ΔH'], ok: 2, ex: 'There is no driving force left in either direction.' },
    { tag: JM, q: 'The standard enthalpy of formation is zero for', o: ['O₃(g)', 'O₂(g)', 'H₂O(l)', 'C(diamond)'], ok: 1, ex: 'It is zero for an element in its most stable standard state. Graphite, not diamond, is carbon’s.' },
    { tag: CB, q: 'Hess’s law works because', o: ['enthalpy is a state function', 'heat is a state function', 'every reaction is exothermic', 'energy can be created'], ok: 0, ex: 'Since ΔH depends only on start and end, any route between them gives the same total.' },
  ],
  equil: [
    { tag: CB, q: 'The pH of 10⁻³ M HCl is', o: ['1', '3', '11', '7'], ok: 1, ex: 'A strong acid ionises fully: [H⁺] = 10⁻³ M, so pH = 3.' },
    { tag: NT, q: 'The pH of 0.01 M NaOH at 25 °C is', o: ['2', '10', '12', '14'], ok: 2, ex: 'pOH = 2, so pH = 14 − 2 = 12.' },
    { tag: JM, q: 'The conjugate base of H₂PO₄⁻ is', o: ['H₃PO₄', 'HPO₄²⁻', 'PO₄³⁻', 'H₂PO₃⁻'], ok: 1, ex: 'Remove one H⁺: H₂PO₄⁻ → HPO₄²⁻.' },
    { tag: NT, q: 'Adding NaCl to a saturated solution of AgCl', o: ['raises the solubility of AgCl', 'lowers the solubility of AgCl', 'does nothing', 'changes Ksp'], ok: 1, ex: 'Common-ion effect: extra Cl⁻ pushes AgCl ⇌ Ag⁺ + Cl⁻ backward.' },
    { tag: JM, q: 'If the solubility of Ag₂CrO₄ is s mol L⁻¹, its Ksp is', o: ['s²', '2s²', '4s³', '27s⁴'], ok: 2, ex: 'Ag₂CrO₄ → 2Ag⁺ + CrO₄²⁻, so Ksp = (2s)²(s) = 4s³.' },
    { tag: CB, q: 'Which is a Lewis acid?', o: ['NH₃', 'BF₃', 'H₂O', 'Cl⁻'], ok: 1, ex: 'Boron in BF₃ has an empty orbital and accepts an electron pair.' },
    { tag: JA, q: 'Which mixture makes a buffer?', o: ['HCl + NaCl', 'CH₃COOH + CH₃COONa', 'NaOH + NaCl', 'HNO₃ + NaNO₃'], ok: 1, ex: 'A weak acid with its salt resists pH change. Strong acids and their salts do not.' },
  ],
  redox: [
    { tag: NT, q: 'The oxidation number of Mn in KMnO₄ is', o: ['+4', '+6', '+7', '+2'], ok: 2, ex: '+1 + x + 4(−2) = 0, so x = +7.' },
    { tag: JM, q: 'In acidic medium MnO₄⁻ becomes Mn²⁺. The n-factor of KMnO₄ is', o: ['1', '3', '5', '7'], ok: 2, ex: 'Mn goes from +7 to +2, gaining 5 electrons.' },
    { tag: CB, q: 'In Zn + Cu²⁺ → Zn²⁺ + Cu, the reducing agent is', o: ['Zn', 'Cu²⁺', 'Zn²⁺', 'Cu'], ok: 0, ex: 'Zn gives electrons to Cu²⁺, so Zn is oxidised and is the reducing agent.' },
    { tag: JM, q: 'The average oxidation state of Fe in Fe₃O₄ is', o: ['+2', '+3', '+8/3', '+4'], ok: 2, ex: '3x = +8, so x = +8/3. Really it is one Fe²⁺ and two Fe³⁺.' },
    { tag: NT, q: 'Which can act only as a reducing agent?', o: ['H₂S', 'SO₂', 'H₂O₂', 'HNO₂'], ok: 0, ex: 'S in H₂S is already at its lowest state, −2, so it can only be oxidised.' },
    { tag: CB, q: 'In MnO₄⁻ + 8H⁺ + n e⁻ → Mn²⁺ + 4H₂O, n is', o: ['3', '4', '5', '8'], ok: 2, ex: 'Charge on the left must equal +2 on the right: −1 + 8 − n = 2, so n = 5.' },
    { tag: JA, q: 'The oxidation number of oxygen in OF₂ is', o: ['−2', '−1', '+1', '+2'], ok: 3, ex: 'F is more electronegative and is always −1, so x + 2(−1) = 0 and x = +2.' },
  ],
  arrows: [
    { tag: CB, ch: 'Class 11 · Ch 8', q: 'Which of these is an electrophile?', o: ['NH₃', 'H₂O', 'NO₂⁺', 'OH⁻'], ok: 2, ex: 'NO₂⁺ is electron-poor and seeks electrons. The others donate lone pairs.' },
    { tag: CB, ch: 'Class 11 · Ch 8', q: 'The IUPAC name of CH₃CH(CH₃)CH₂CH₃ is', o: ['2-methylbutane', '3-methylbutane', 'pentane', '2-ethylpropane'], ok: 0, ex: 'The longest chain has 4 carbons, numbered so the methyl gets the lowest locant, 2.' },
    { tag: NT, ch: 'Class 11 · Ch 8', q: 'How many α-hydrogens can take part in hyperconjugation in the tert-butyl cation, (CH₃)₃C⁺?', o: ['3', '6', '9', '12'], ok: 2, ex: 'Three methyl groups with three C–H bonds each: 9.' },
    { tag: JM, ch: 'Class 11 · Ch 8', q: 'Which group shows a +R (+M) effect on a benzene ring?', o: ['–NO₂', '–CN', '–OH', '–CHO'], ok: 2, ex: 'The O lone pair in –OH donates into the ring. The others pull electrons out (−R).' },
    { tag: CB, ch: 'Class 12 · Ch 6', q: 'Chlorobenzene resists nucleophilic substitution much more than chloromethane because', o: ['its C–Cl bond has partial double-bond character', 'Cl is larger in chlorobenzene', 'benzene is a nucleophile', 'it is a gas'], ok: 0, ex: 'Resonance with the ring gives C–Cl partial double-bond character, and the carbon is sp².' },
    { tag: JM, ch: 'Class 12 · Ch 6', q: '2-Bromobutane is heated with alcoholic KOH. The major product is', o: ['but-1-ene', 'but-2-ene', 'butan-2-ol', 'butane'], ok: 1, ex: 'Elimination follows Saytzeff’s rule: the more substituted alkene forms.' },
    { tag: NT, ch: 'Class 12 · Ch 6', q: 'The best reagent to turn ethanol into chloroethane is', o: ['Cl₂', 'SOCl₂ with pyridine', 'NaCl', 'HCl alone at room temperature'], ok: 1, ex: 'The by-products SO₂ and HCl are gases and escape, leaving pure chloroethane.' },
  ],
  hydro: [
    { tag: JM, q: 'Ozonolysis of but-2-ene gives', o: ['two molecules of ethanal', 'methanal and propanal', 'two molecules of propanone', 'ethanoic acid only'], ok: 0, ex: 'The C=C splits in the middle and each half becomes CH₃CHO.' },
    { tag: NT, q: 'Which hydrogen is the most acidic?', o: ['H in ethane', 'H in ethene', 'H in ethyne', 'H in methane'], ok: 2, ex: 'The sp carbon in ethyne has 50% s character, so it holds the carbanion’s charge best.' },
    { tag: CB, q: 'Benzene mainly undergoes', o: ['electrophilic addition', 'electrophilic substitution', 'nucleophilic substitution', 'free-radical addition'], ok: 1, ex: 'Substitution keeps the aromatic sextet intact. Addition would destroy it.' },
    { tag: JM, q: 'HBr adds to propene in the presence of peroxide. The major product is', o: ['1-bromopropane', '2-bromopropane', 'propane', 'propan-2-ol'], ok: 0, ex: 'Peroxide effect (Kharasch): a radical mechanism gives the anti-Markovnikov product.' },
    { tag: NT, q: 'The number of σ and π bonds in ethyne is', o: ['2 σ, 3 π', '3 σ, 2 π', '5 σ, 0 π', '4 σ, 1 π'], ok: 1, ex: 'Two C–H σ bonds, one C–C σ bond and two C–C π bonds.' },
    { tag: JA, q: 'Which species is aromatic?', o: ['Cyclopentadiene', 'Cyclopentadienyl anion', 'Cyclooctatetraene', 'Cyclobutadiene'], ok: 1, ex: 'The anion is planar, fully conjugated and has 6 π electrons (4n + 2 with n = 1).' },
    { tag: CB, q: 'CH₃Br reacts with sodium in dry ether (Wurtz reaction) to give', o: ['methane', 'ethane', 'propane', 'ethene'], ok: 1, ex: 'Two methyl groups join: 2CH₃Br + 2Na → CH₃–CH₃ + 2NaBr.' },
  ],
  solutions: [
    { tag: JM, q: '46 g of ethanol is mixed with 36 g of water. The mole fraction of ethanol is', o: ['0.25', '0.33', '0.5', '0.67'], ok: 1, ex: '1 mol ethanol and 2 mol water: 1 / 3 = 0.33.' },
    { tag: NT, q: 'A non-volatile solute makes the solvent’s mole fraction 0.9. If p° = 200 mm Hg, the solution’s vapour pressure is', o: ['20 mm Hg', '180 mm Hg', '200 mm Hg', '222 mm Hg'], ok: 1, ex: 'Raoult’s law: p = x(solvent) × p° = 0.9 × 200 = 180 mm Hg.' },
    { tag: JM, q: 'For 0.1 m NaCl in water (Kf = 1.86 K kg mol⁻¹, full dissociation), ΔTf is about', o: ['0.186 K', '0.372 K', '0.558 K', '1.86 K'], ok: 1, ex: 'ΔTf = i Kf m = 2 × 1.86 × 0.1 = 0.372 K.' },
    { tag: NT, q: 'Which 0.1 M aqueous solution has the highest boiling point?', o: ['Glucose', 'Urea', 'NaCl', 'CaCl₂'], ok: 3, ex: 'CaCl₂ gives 3 ions (i = 3), the most particles, so the biggest elevation.' },
    { tag: CB, q: 'Henry’s law says the solubility of a gas in a liquid is proportional to', o: ['temperature', 'the gas’s partial pressure', 'the liquid’s volume', 'the gas’s molar mass'], ok: 1, ex: 'p = K_H x: more pressure pushes more gas into solution.' },
    { tag: JM, q: 'A solution showing large positive deviation from Raoult’s law forms', o: ['a maximum-boiling azeotrope', 'a minimum-boiling azeotrope', 'an ideal solution', 'no azeotrope'], ok: 1, ex: 'Its vapour pressure is higher than ideal, so it boils at a lower temperature than either component.' },
    { tag: CB, q: 'Osmotic pressure of a dilute solution is given by', o: ['π = CRT', 'π = RT / C', 'π = C / RT', 'π = nR / T'], ok: 0, ex: 'π = CRT (multiplied by i if the solute dissociates).' },
  ],
  electro: [
    { tag: NT, q: 'The charge needed to deposit 1 mol of Cu from Cu²⁺ is', o: ['96 500 C', '193 000 C', '48 250 C', '289 500 C'], ok: 1, ex: 'Cu²⁺ + 2e⁻ → Cu needs 2 F = 2 × 96 500 C.' },
    { tag: JM, q: 'For Zn | Zn²⁺ (0.01 M) || Cu²⁺ (1 M) | Cu with E° = 1.10 V at 298 K, E(cell) is about', o: ['1.04 V', '1.10 V', '1.16 V', '1.22 V'], ok: 2, ex: 'E = 1.10 − (0.059 / 2) log(0.01 / 1) = 1.10 + 0.059 ≈ 1.16 V.' },
    { tag: CB, q: 'On dilution, the molar conductivity of a strong electrolyte', o: ['increases slightly', 'decreases sharply', 'stays the same', 'drops to zero'], ok: 0, ex: 'Ions are less crowded and move more freely, so Λm rises gently towards Λ°m.' },
    { tag: JM, q: 'Kohlrausch’s law is mainly used to find', o: ['Λ°m of a weak electrolyte', 'the emf of a cell', 'the pH of a buffer', 'Faraday’s constant'], ok: 0, ex: 'Λ°m of acetic acid can’t be got by extrapolation, so it is built from the ions’ limiting conductivities.' },
    { tag: NT, q: 'In the electrolysis of aqueous NaCl, the product at the cathode is', o: ['Na', 'H₂', 'Cl₂', 'O₂'], ok: 1, ex: 'Water is reduced more easily than Na⁺, so H₂ is released.' },
    { tag: CB, q: 'Rusting of iron is an example of', o: ['electrochemical corrosion', 'a neutralisation reaction', 'sublimation', 'photosynthesis'], ok: 0, ex: 'Tiny anodic and cathodic regions on the iron form an electrochemical cell.' },
    { tag: JM, q: 'The unit of the cell constant (l / A), as usually quoted in the lab, is', o: ['cm', 'cm⁻¹', 'S cm', 'S cm⁻¹'], ok: 1, ex: 'Length divided by area gives cm⁻¹.' },
  ],
  kinetics: [
    { tag: CB, q: 'A first-order reaction has k = 0.693 min⁻¹. Its half-life is', o: ['0.693 min', '1 min', '2 min', '10 min'], ok: 1, ex: 't½ = 0.693 / k = 0.693 / 0.693 = 1 min.' },
    { tag: NT, q: 'For a zero-order reaction, the half-life is', o: ['independent of [A]₀', 'directly proportional to [A]₀', 'inversely proportional to [A]₀', 'proportional to [A]₀²'], ok: 1, ex: 't½ = [A]₀ / 2k for zero order.' },
    { tag: JM, q: 'A reaction’s rate doubles for every 10 K rise. Going from 300 K to 330 K, the rate increases', o: ['3 times', '6 times', '8 times', '9 times'], ok: 2, ex: 'Three 10 K steps: 2³ = 8.' },
    { tag: NT, q: 'The molecularity of an elementary reaction cannot be', o: ['1', '2', '3', '0.5'], ok: 3, ex: 'Molecularity counts colliding species, so it is always a whole number.' },
    { tag: JM, q: 'For a first-order reaction, a plot of ln[A] against time is', o: ['a straight line with slope −k', 'a straight line with slope +k', 'a parabola', 'a horizontal line'], ok: 0, ex: 'ln[A] = ln[A]₀ − kt, which is a straight line.' },
    { tag: CB, q: 'A catalyst speeds up a reaction by', o: ['raising ΔH', 'lowering the activation energy', 'shifting the equilibrium', 'raising the temperature'], ok: 1, ex: 'It provides a new route with a lower Ea. ΔH and K stay the same.' },
    { tag: JA, q: 'In the Arrhenius equation k = A e^(−Ea/RT), a plot of ln k against 1/T has slope', o: ['−Ea / R', 'Ea / R', '−R / Ea', 'A'], ok: 0, ex: 'ln k = ln A − (Ea / R)(1 / T).' },
  ],
  dblock: [
    { tag: NT, q: 'The highest oxidation state shown by manganese is', o: ['+4', '+6', '+7', '+8'], ok: 2, ex: 'As in KMnO₄: all seven 3d and 4s electrons are used.' },
    { tag: CB, q: 'Zn, Cd and Hg are not usually called transition elements because', o: ['they have full d¹⁰ shells in the atom and their common ions', 'they are liquids', 'they have no d electrons', 'they are non-metals'], ok: 0, ex: 'A transition element needs an incompletely filled d subshell in the atom or a common ion.' },
    { tag: JM, q: 'Acidified K₂Cr₂O₇ oxidises SO₂. The colour changes from', o: ['green to orange', 'orange to green', 'purple to colourless', 'yellow to blue'], ok: 1, ex: 'Orange Cr₂O₇²⁻ (+6) is reduced to green Cr³⁺.' },
    { tag: NT, q: 'Which ion has the most unpaired electrons?', o: ['Ti³⁺', 'V³⁺', 'Cr³⁺', 'Mn²⁺'], ok: 3, ex: 'Mn²⁺ is 3d⁵ with five unpaired electrons.' },
    { tag: JM, q: 'The most common oxidation state of the lanthanoids is', o: ['+2', '+3', '+4', '+5'], ok: 1, ex: 'Losing two 6s electrons and one 5d or 4f electron gives +3.' },
    { tag: CB, q: 'Transition metals readily form alloys because', o: ['their atomic sizes are similar', 'they are all magnetic', 'they have high ionisation enthalpy', 'they are coloured'], ok: 0, ex: 'Atoms of similar size can replace each other in the metal lattice.' },
    { tag: JA, q: 'Which compound is coloured because of d–d transitions?', o: ['ZnSO₄', 'CuSO₄·5H₂O', 'ScCl₃', 'TiO₂'], ok: 1, ex: 'Cu²⁺ is 3d⁹. Zn²⁺ (d¹⁰), Sc³⁺ and Ti⁴⁺ (d⁰) have no d–d transitions.' },
  ],
  complex: [
    { tag: NT, q: 'How many geometrical isomers does square planar [Pt(NH₃)₂Cl₂] have?', o: ['1', '2', '3', '4'], ok: 1, ex: 'cis (like groups side by side) and trans (opposite).' },
    { tag: JM, q: 'Which ligand produces the largest crystal-field splitting?', o: ['I⁻', 'Cl⁻', 'H₂O', 'CN⁻'], ok: 3, ex: 'CN⁻ is near the strong-field end of the spectrochemical series.' },
    { tag: CB, q: 'The denticity of EDTA⁴⁻ is', o: ['2', '4', '5', '6'], ok: 3, ex: 'It binds through 2 N and 4 O atoms: hexadentate.' },
    { tag: JM, q: 'The spin-only magnetic moment of [Fe(CN)₆]³⁻ is about', o: ['0 BM', '1.73 BM', '3.87 BM', '5.92 BM'], ok: 1, ex: 'Fe³⁺ is d⁵. CN⁻ is strong-field, so it is low-spin with one unpaired electron: √3 ≈ 1.73 BM.' },
    { tag: NT, q: 'The hybridisation and shape of [Ni(CO)₄] are', o: ['dsp², square planar', 'sp³, tetrahedral', 'd²sp³, octahedral', 'sp³d², octahedral'], ok: 1, ex: 'Ni is in the 0 state (3d¹⁰ after pairing), so it uses 4s and 4p: sp³.' },
    { tag: JM, q: '[Co(NH₃)₅Br]SO₄ and [Co(NH₃)₅SO₄]Br are', o: ['linkage isomers', 'ionisation isomers', 'geometrical isomers', 'optical isomers'], ok: 1, ex: 'They swap which ion is inside the sphere and which is outside, so they give different ions in solution.' },
    { tag: CB, q: 'In Werner’s theory, the primary valency of the metal corresponds to its', o: ['coordination number', 'oxidation state', 'number of ligands', 'atomic number'], ok: 1, ex: 'Primary valency is ionisable and equals the oxidation state. Secondary valency is the coordination number.' },
  ],
  alcohols: [
    { tag: CB, q: 'Phenol in the Reimer–Tiemann reaction (CHCl₃, NaOH) gives', o: ['salicylic acid', 'salicylaldehyde', 'benzoic acid', 'picric acid'], ok: 1, ex: 'A –CHO group is introduced at the ortho position.' },
    { tag: JM, q: 'The best way to make tert-butyl methyl ether by Williamson synthesis is', o: ['(CH₃)₃CBr + CH₃ONa', '(CH₃)₃CONa + CH₃Br', '(CH₃)₃COH + CH₃OH', 'CH₃Br + (CH₃)₃CBr'], ok: 1, ex: 'The halide must be primary. A tertiary halide with a strong base mostly eliminates.' },
    { tag: NT, q: 'Ethanol boils much higher than methoxymethane (same molar mass) because', o: ['ethanol molecules hydrogen-bond to each other', 'ethanol is ionic', 'methoxymethane is polymeric', 'ethanol has more carbons'], ok: 0, ex: 'Ethers have no O–H, so they cannot hydrogen-bond to each other.' },
    { tag: JM, q: 'Ethanol heated with conc. H₂SO₄ at 443 K mainly gives', o: ['ethoxyethane', 'ethene', 'ethanal', 'ethanoic acid'], ok: 1, ex: 'At high temperature, intramolecular dehydration (elimination) wins. At 413 K the ether forms.' },
    { tag: NT, q: 'Phenol is more acidic than ethanol because', o: ['the phenoxide ion is stabilised by resonance', 'phenol is heavier', 'ethanol has no oxygen', 'phenol is a gas'], ok: 0, ex: 'The negative charge spreads into the ring.' },
    { tag: CB, q: 'Kolbe’s reaction of sodium phenoxide with CO₂ gives, after acidification,', o: ['salicylic acid', 'benzoic acid', 'phenyl acetate', 'catechol'], ok: 0, ex: 'CO₂ is added at the ortho position to give 2-hydroxybenzoic acid.' },
    { tag: JM, q: 'A secondary alcohol oxidised with PCC gives', o: ['an aldehyde', 'a ketone', 'a carboxylic acid', 'an alkene'], ok: 1, ex: 'Secondary alcohols oxidise to ketones and stop there.' },
  ],
  carbonyl: [
    { tag: NT, q: 'Which compound undergoes the Cannizzaro reaction?', o: ['Ethanal', 'Propanal', 'Benzaldehyde', 'Propanone'], ok: 2, ex: 'Cannizzaro needs an aldehyde with no α-hydrogen.' },
    { tag: CB, q: 'Aldol condensation requires the carbonyl compound to have', o: ['an α-hydrogen', 'no α-hydrogen', 'a benzene ring', 'a –COOH group'], ok: 0, ex: 'Base removes an α-H to form the enolate that attacks another carbonyl.' },
    { tag: JM, q: 'Clemmensen reduction (Zn–Hg, conc. HCl) converts a ketone’s C=O into', o: ['CH–OH', 'CH₂', 'COOH', 'C=C'], ok: 1, ex: 'The carbonyl group is reduced all the way to a methylene group.' },
    { tag: JM, q: 'Towards nucleophilic addition, the order of reactivity is', o: ['HCHO > CH₃CHO > CH₃COCH₃', 'CH₃COCH₃ > CH₃CHO > HCHO', 'CH₃CHO > HCHO > CH₃COCH₃', 'all equal'], ok: 0, ex: 'Alkyl groups crowd the carbon and push electrons in, making it less electrophilic.' },
    { tag: NT, q: 'Which compound gives a red precipitate with Fehling’s solution?', o: ['Benzaldehyde', 'Ethanal', 'Propanone', 'Acetophenone'], ok: 1, ex: 'Aliphatic aldehydes reduce Fehling’s to red Cu₂O. Benzaldehyde does not.' },
    { tag: CB, q: 'The Hell–Volhard–Zelinsky reaction gives', o: ['an α-halo carboxylic acid', 'an acid chloride', 'an ester', 'an amide'], ok: 0, ex: 'X₂ with red P replaces an α-hydrogen of the acid with a halogen.' },
    { tag: JA, q: 'Which is the strongest acid?', o: ['Benzoic acid', 'p-Nitrobenzoic acid', 'p-Methoxybenzoic acid', 'p-Methylbenzoic acid'], ok: 1, ex: '–NO₂ withdraws electrons and stabilises the carboxylate. –OCH₃ and –CH₃ donate.' },
  ],
  amines: [
    { tag: CB, q: 'A primary amine heated with CHCl₃ and alcoholic KOH gives a foul-smelling', o: ['nitrile', 'isocyanide', 'amide', 'nitro compound'], ok: 1, ex: 'The carbylamine test works only for primary amines.' },
    { tag: JM, q: 'Gabriel phthalimide synthesis is used to prepare', o: ['primary aliphatic amines', 'secondary amines', 'tertiary amines', 'aromatic primary amines'], ok: 0, ex: 'Aryl halides do not undergo the needed nucleophilic substitution, so aniline cannot be made this way.' },
    { tag: NT, q: 'Benzenediazonium chloride couples with phenol in alkaline solution to give', o: ['p-hydroxyazobenzene', 'chlorobenzene', 'aniline', 'benzoic acid'], ok: 0, ex: 'Coupling at the para position gives an orange azo dye.' },
    { tag: JM, q: 'Acetamide with Br₂ and NaOH (Hoffmann bromamide degradation) gives', o: ['ethylamine', 'methylamine', 'acetonitrile', 'acetic acid'], ok: 1, ex: 'The amine formed has one carbon fewer than the amide.' },
    { tag: CB, q: 'Aniline with bromine water at room temperature gives', o: ['2-bromoaniline', '4-bromoaniline', '2,4,6-tribromoaniline', 'no reaction'], ok: 2, ex: '–NH₂ activates the ring so strongly that all ortho and para positions react.' },
    { tag: NT, q: 'In the gas phase, the order of basic strength is', o: ['NH₃ > 1° > 2° > 3°', '3° > 2° > 1° > NH₃', '2° > 3° > 1° > NH₃', '1° > 2° > 3° > NH₃'], ok: 1, ex: 'Without water to solvate the ions, only the +I effect counts, so more alkyl groups mean more basic.' },
    { tag: JA, q: 'Nitrating aniline directly gives a lot of the meta product because', o: ['in strong acid most aniline becomes anilinium ion, which is meta-directing', '–NH₂ is meta-directing', 'nitration is always meta', 'the ring is deactivated by –NH₂'], ok: 0, ex: '–NH₃⁺ withdraws electrons and directs meta. That is why –NH₂ is first protected by acetylation.' },
  ],
  bio: [
    { tag: NT, q: 'Glucose heated for a long time with HI gives', o: ['n-hexane', 'gluconic acid', 'sorbitol', 'ethanol'], ok: 0, ex: 'This shows all six carbons of glucose are in a straight chain.' },
    { tag: CB, q: 'A deficiency of which vitamin causes scurvy?', o: ['A', 'B₁', 'C', 'D'], ok: 2, ex: 'Vitamin C (ascorbic acid).' },
    { tag: JM, q: 'The α-helix of a protein is held together mainly by', o: ['hydrogen bonds between C=O and N–H in the chain', 'disulphide bonds only', 'ionic bonds', 'peptide bonds'], ok: 0, ex: 'Each C=O hydrogen-bonds to an N–H four residues further on.' },
    { tag: NT, q: 'Which base is found in RNA but not in DNA?', o: ['Adenine', 'Thymine', 'Uracil', 'Cytosine'], ok: 2, ex: 'RNA uses uracil in place of thymine.' },
    { tag: CB, q: 'Glucose and fructose, both C₆H₁₂O₆, are', o: ['anomers', 'functional isomers', 'enantiomers', 'identical'], ok: 1, ex: 'Glucose is an aldose and fructose a ketose: different functional groups.' },
    { tag: JM, q: 'When a protein is denatured, which structure stays intact?', o: ['Primary', 'Secondary', 'Tertiary', 'Quaternary'], ok: 0, ex: 'Denaturation breaks hydrogen bonds and other weak forces, but not the peptide bonds of the sequence.' },
    { tag: NT, q: 'At its isoelectric point, an amino acid', o: ['has no net charge and exists as a zwitterion', 'is fully positive', 'is fully negative', 'is insoluble in water'], ok: 0, ex: 'The –NH₃⁺ and –COO⁻ charges cancel.' },
  ],
}

// interleave the two sets in a fixed, per-chapter order so no chapter reads as a block of identical cards
const mix = (a: Pyq[], b: Pyq[], seed: number) => {
  const all = [...a, ...b], out: Pyq[] = []
  let k = seed
  while (all.length) { k = (k * 7 + 3) % all.length || 0; out.push(all.splice(k, 1)[0]) }
  return out
}
// spread the right answers across A–D; numeric option lists keep their ascending order, as in real papers
const numeric = (o: string[]) => o.every((x) => /^[−\-+]?[\d.]/.test(x))
const spread = (q: Pyq, n: number): Pyq => {
  if (numeric(q.o)) return q
  const r = (n * 3 + q.q.length) % q.o.length, o = q.o.map((_, i) => q.o[(i + r) % q.o.length])
  return { ...q, o, ok: (q.ok - r + q.o.length) % q.o.length }
}
export const PYQ: Record<string, Pyq[]> = Object.fromEntries(Object.keys(BASE).map((id, i) => [id, mix(BASE[id], MORE[id] ?? [], i + 2).map(spread)]))
