/* Vendor tables per vehicle type, generated from the 67 tuning-vendor saves in
   "Saves example/tuning vendors". One float per slot at +0x27 holds the
   multiplier of the selected vendor; the index byte at +0x6E picks it. Cars and
   motorcycles share category indexes but not vendor lists. */
(() => {
  "use strict";

  const TUNE_VENDORS = {
    stock: { car: 0.6789, bike: 11.0211 },
    car:   {
    0: { names: ["5zigen", "Apexi", "Borla", "Buschur Racing", "DC Sport", "Espelir", "Flowtech", "HKS", "Hooker", "Injen Technology", "MAC", "Moroso", "Turbo XS"], floats: [0.9601, 1.205, 1.4018, 1.6667, 1.8965, 2.0837, 2.504, 2.7283, 2.935, 3.1073, 3.3497, 3.5802, 3.7519] },
    1: { names: ["5zigen", "AEM Brute Force", "DC Sports", "Holley", "Hooker Headers"], floats: [0.8275, 1.0419, 1.2024, 1.3488, 1.5012] },
    2: { names: ["AEM", "APC", "APEXI", "Buschur Racing", "HKS", "Injen Technology", "MAC", "Tenzo R Racing Sports", "Turbo XS", "Vortech"], floats: [1.7913, 1.961, 2.0918, 2.2371, 2.4584, 2.6092, 2.7582, 2.9362, 3.2466, 3.3965] },
    3: { names: ["APEXI", "BUSCHUR Racing", "EATON", "HKS", "PAXTON", "SARD", "VORTECH", "WEIAND"], floats: [3.7588, 3.918, 4.0679, 4.1942, 4.3166, 4.4281, 4.5315, 4.5978] },
    4: { names: ["湾岸 Custom"], floats: [4.9271] },
    5: { names: ["AEM", "APEXI", "HKS", "Turbo XS"], floats: [5.1376, 5.1972, 5.2638, 5.3216] },
    6: { names: ["NOS", "ZEX"], floats: [5.4597, 5.5181] },
    7: { names: ["Advanced Clutch Technology", "Centerforce", "Clutch Masters", "Exedy", "HKS"], floats: [5.6558, 5.7781, 5.8654, 5.9483, 6.0214] },
    8: { names: ["Master Engineering"], floats: [6.1632] },
    9: { names: ["Apexi", "Eibach Springs", "Espelir", "HKS"], floats: [6.2985, 6.3854, 6.4604, 6.5223] },
    10: { names: ["Buschur Racing", "Eibach Springs"], floats: [6.664, 6.7467] },
    11: { names: ["Brembo", "Project μ"], floats: [6.8621, 6.9268] },
    12: { names: ["BFGoodrich", "Pirelli"], floats: [7.2771, 7.579] }
  },
    bike:   {
    0: { names: ["Muzzys"], floats: [9.0797] },
    4: { names: ["湾岸 Custom"], floats: [9.3316] },
    5: { names: ["湾岸 Custom"], floats: [9.7159] },
    6: { names: ["Muzzys"], floats: [10.0158] },
    8: { names: ["湾岸 Custom"], floats: [10.3243] },
    12: { names: ["Pirelli"], floats: [10.6832] }
  }
  };

  Object.assign(MCLA.data, { TUNE_VENDORS });
})();
