# Geant4 simulation of the Radiacode Zero

Makes `docs/js/data-geant4.js`: the response of the sensor to single photon energies from 30 keV to 300 MeV and to whole
sources. Written for Geant4 11.4.3; the easiest way to get it with all data is conda-forge
(`micromamba create -n g4 -c conda-forge "geant4=11.4.3=noqt*" cxx-compiler cmake make`).

```
cmake -S . -B build && cmake --build build
mkdir -p out fld
xargs -P4 -L1 ./run-detector.sh < jobs-detector.txt     # sensor: photons, electrons, positrons, muons, protons, neutrons
xargs -P4 -L1 ./run-source.sh < jobs-sources.txt        # decays in walls, soil, air and small sources
export PARMA=/path/to/PARMA                             # PARMA 4.10 (EXPACS), only its text files are read
python analyze_g4.py                                    # table of effective areas and k
python fields.py                                        # dose rates in room and soil against published values
python flight.py                                        # cosmic radiation on a flight and at the ground
python make_data.py                                     # writes ../docs/js/data-geant4.js
```

## What is simulated

- `zero.cc`: 14 mm polystyrene cube with light quenching (Birks, 0.126 mm/MeV), either in a plain 1.5 mm polycarbonate box
  or in the whole 127 x 34 x 21 mm case with SiPM, circuit board and battery. Where those parts sit is a guess.
  Physics: FTFP_BERT with the most detailed electromagnetic models (EMZ), neutrons with HP. Production cut 10 um.
- `field.cc`: K-40, the whole U-238 and Th-232 series, radon daughters and single nuclides decay in the 20 cm concrete
  walls of a 4 x 5 x 2.8 m room, in the room air, in soil or in a small source.

## From pulses to the dose reading

The firmware is not published. The scripts look for a weight per pulse height that gives the right ambient dose H*(10)
for every photon energy from 100 keV to 3 MeV, as the specification promises. Everything outside that range is an
extrapolation; the band in the app compares pulse thresholds of 10 to 30 keV and, above 3 MeV, a second form of the weight.

## Checks

| | simulated | reference |
|---|---|---|
| Cs-137, cps per uSv/h, no scaling | 16.8 | 16 (specification) |
| Co-60, cps per uSv/h, no scaling | 8.9 | 8 (specification) |
| Soil, K-40 / U / Th, nGy/h per Bq/kg at 1 m | 0.0426 / 0.462 / 0.634 | 0.0417 / 0.462 / 0.604 (UNSCEAR) |
| Concrete room, K-40 / U / Th, nGy/h per Bq/kg | 0.077 / 0.82 / 1.13 | 0.080 / 0.92 / 1.1 (EU) |

## Open question

On a flight the simulation gives about the right count rate, but k near 2 instead of the measured 0.78. No fixed weight per
pulse explains that together with the low readings at home. The device seems to treat large pulses differently at low
dose rates. The app therefore uses the measured k for flights and leaves the cosmic dose at the ground open.
