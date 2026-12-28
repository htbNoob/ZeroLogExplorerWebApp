# Zero log explorer, web app

**https://htbnoob.github.io/ZeroLogExplorerWebApp/**

Analyses CSV exports and tracks from a Radiacode Zero in the browser, and can read the device live. The Zero
reports a count rate and a dose rate but no spectrum; their ratio **k = count rate ÷ dose rate** still tells you
how hard the radiation is, so it works as a spectrum with a single bin.

![The analysis of an example log](docs/preview.png)

This is the web version of the Android tool [zero-log-explorer](https://github.com/htbNoob/zero-log-explorer).
The calculations are the same code; the layout is new, and everything that needed the Android app now uses
browser functions. There is no server: files stay on your device, and the page works offline after the first visit.

## Tabs

- **Analysis**: open one or more CSV exports (button, or drop them on the page). Timeline with count rate and dose
  rate, k of any window with the background taken off, the k scale, episodes, steady stretches and places, the test
  "single line or natural mix?", k over time, daily cycle, distributions, energy model and k guide.
- **Live**: connects by Bluetooth or USB, records, shows k as it builds up, and calibrates the detector model with
  known sources. A demo device speaks the same protocol, for trying it without hardware.
- **Tracks**: finds spots that stand out along tracks recorded with the Radiacode app (`.zrctrk`, `.rctrk`), and
  compares them with the nearest official station (BfS, Germany only).
- **Isotopes**, **Reference**: gamma lines, natural series, German dose limits, formulas, calculators.
- **Simulations**: simulated fields, and a lab that runs the Monte Carlo in the browser with your own geometry.

An example log and an example track are built in. Both are simulated.

## Which browser

Everything except the device connection runs in any current browser. Web pages may use Bluetooth and USB only in
Chrome, Edge and other Chromium browsers, on a computer or an Android phone, not in Safari or Firefox. Close the
official Radiacode app before connecting, and leave the page in front while recording, because browsers slow down
hidden pages.

**Mix of sources** (Analysis) looks for the shares of simulated or own measured sources that give both the count rate and
the dose rate of a window. The device reports only these two numbers, so two sources have one solution; with more, the
page shows how much each could contribute.

The energy model and the sources come from a Geant4 simulation of the sensor (photons from 30 keV to 300 MeV, cosmic
particles, and the decays of the nuclides in walls and soil), see [simulation-geant4](simulation-geant4).

Bluetooth is the easier way: switch it on in the Zero's settings and close the Radiacode app on the phone. USB on
Windows needs the WinUSB driver (for example with [Zadig](https://zadig.akeo.ie)); without a driver the device does not
even appear in the browser's list. USB on Linux needs a udev rule for the device. The Live tab shows the steps when no
device is found.

Chrome and Edge can install the page as an app (menu, "Install"). On Android, a CSV or track can then be shared
straight from the Radiacode app to it.

## What leaves the device

Nothing, with one exception that you start yourself: "Official station" downloads the station list of the German
Federal Office for Radiation Protection (`www.imis.bfs.de`), picks the nearest station in the browser, and asks for
that station's readings. Your position is not sent. Map links open only when you press them.

## Differences from the Android version

- Count rate and dose rate are drawn in separate lanes instead of over each other with two axes.
- In the first blocks of a live phase (fewer than four), the error of k was stated far too small, so a calibration
  point could look "precise enough" after ten seconds. It now follows from the number of counts.
- "Reset to defaults" under the calibration points did nothing (two buttons shared one name). Resetting the points
  and going back to the simulated model are now two separate buttons.
- "k over time" stretched its axis over years when the window held only one bin.

- The stored energy spectra of the four room fields (Simulations) had single bins up to six times too high, because
  empty bins were filled by interpolation in `simulation/analyze.py`. They come from a rerun now. Dose, count rate
  and k of these fields were not affected.

## Uncertainties

Every chart shows them. Histogram bars carry the 68 % Poisson interval of the number of records, intervals or
blocks in the bar (Gehrels 1986), which is ±√n for more than a few and stays correct for one or two. Averages carry
their standard error, smoothed curves a band. In simulated steady fields 66 to 74 % of the points lie within one
error bar of the true value. The errors of the stored simulations come from 20 independent reruns; they are
statistics only and say nothing about unknown material activities or the detector model.

## Statistics and fits

A tab in the analysis, for the chosen window, for all places or a single one, with or without the episodes:

- **Distribution** of counts, dose rate, k or approximate energy per interval (k and energy raw or net of
  background), with adjustable interval length, bins and fit range. Functions:
  Poisson, negative binomial, Gaussian, two and three Gaussians, Gaussian on a flat baseline, Student t, log-normal,
  gamma, or a formula of your own. Binned maximum likelihood (Baker and Cousins 1984).
- **Baseline over time**: constant, line, parabola, cubic, daily wave, line with daily wave, decay to a level, step, or
  a formula of your own. Weighted least squares; intervals that stick out are listed.
- **Noise and interval length**: Allan deviation against interval length, compared with counting noise.

Each fit gives parameters with errors, χ², p-value, distances in σ and a comparison of all functions by BIC, and can be
saved as CSV. Checked against scipy (same parameters and deviance) and with 300 invented data sets per function:
fitted values scatter by 0.9 to 1.1 of the stated errors, and p falls below 0.05 in 3 to 7 % of the cases.

## Publishing with GitHub Pages

Settings, Pages, "Deploy from a branch", branch `main`, folder `/docs`. There is no build step: `docs/` is the page.

    docs/index.html      the page
    docs/css/app.css     its look
    docs/js/             plain scripts, loaded in order; data-*.js hold tables, montecarlo-worker.js the simulation
    docs/sw.js           offline copy and sharing (list new files here)

After changing scripts or styles, raise the version tag (`?v=…`) in `docs/index.html`, and in `docs/js/lab.js` for the
worker, so that browsers do not mix old and new files.

To try it locally: `python3 -m http.server --directory docs` and open http://localhost:8000/.

## Credits

Nuclide data: IAEA IsotopeBrowser. Device protocol after [radiacode](https://github.com/cdump/radiacode) and
[radiacode.js](https://github.com/bsharper/radiacode.js). Charts: [uPlot](https://github.com/leeoniya/uPlot).
Typeface: Fira Sans. Licences in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). Not a Radiacode product.
