---
name: PTRO Volatility Forecasting
description: Volatility read as depth in PTRO's own ground
colors:
  rail: "#0A5D46"
  accent: "#0B5D47"
  ground: "#EDF1EF"
  surface: "#FFFFFF"
  ink: "#13211C"
  ink-secondary: "#4A5A54"
  series-1: "#0E7A5C"
  series-2: "#D0661B"
  series-3: "#3F6FC4"
  risk-low: "#DCEBE2"
  risk-medium: "#F1E6C6"
  risk-high: "#F4D6B9"
  risk-extreme: "#EBBFB4"
  landing-green: "#0A5D46"
  landing-low: "#07402F"
  landing-pale: "#BFE4CD"
  landing-amber: "#FFC83D"
  landing-red: "#D8391B"
  landing-lime: "#CDEA6D"
  landing-ink: "#062E23"
typography:
  body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
  landing-body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
  landing-display:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
---

# Design System: PTRO Volatility Forecasting

## Overview
Two looks share the product. Ringkasan is a landing page with its own look, described under Landing. Everything else here describes the four app pages.

An open-pit bench section: every volatility reading is drawn over four strata cut at PTRO's own P25, P75 and P95. Light only, for reading in a lit room. Components come from Astryx (`@astryxdesign/core`), themed in `Tugas_Final/app/frontend/src/theme.ts`.

## Colors
- The rail is the exact green of the Petrosea logo. Both logos sit on white plates.
- Risk tints mean risk and nothing else. Risk always carries a name and an icon as well.
- Series colors have a fixed order: green, orange, blue. They were checked for color-vision separation on white.

## Typography
Archivo for everything. Headings are widened to 112%. Figures are tabular, with Indonesian number and date formats.

## Layout
Side rail plus one column, 1180px at most, 48px between sections. The rail becomes a top bar with a drawer on narrow screens. Wide tables scroll sideways on phones.

## Components
- `Verdict`: the risk class as a sentence, then the strata chart ending in the t+1 marker.
- `ChartPanel`: title, note, controls, chart, and a table view of the same data.
- `LineChart`, `Histogram`, `DensityChart`: SVG with pointer and arrow-key readouts.

## Motion
The forecast fades in once, 280ms, when the model finishes. Buttons scale to 0.97 on press. Page changes and chart readouts do not animate. Reduced motion removes movement.

## Landing
Ringkasan is an old exchange board (`src/Landing.tsx`, `src/landing.css`).
- Color: Petrosea green, then white and pale green grounds. On the board, dark green, pale green, amber and red mean low, medium, high and extreme risk; amber and red appear nowhere else. Lime marks actions and the last step. The board always has a legend with names and limits.
- Photos: Petrosea's own operations only, in `src/photos/`, credited in the footer. They were taken from petrosea.com and are copyright PT Petrosea Tbk. Sources: `tambang` 2024/10/Slider-Homepage-1_.jpg, `truk` 2019/03/mining-detail.jpg, `batubara` 2019/04/investor-banner-2.jpg, `pusat-operasi` 2024/10/Slider-Homepage-2_update.jpg, all under petrosea.com/wp-content/uploads/.
- Section changes: a straight top-to-bottom gradient (`Blend`) from one ground to the next, 112 to 208px tall. No text sits on it.
- Type: Sofia Sans Extra Condensed on flaps, headings and facts; Sofia Sans for text.
- Flaps: the title is 2 rows of 16, or 4 rows of 11 on phones. The hinge line appears only on large flaps, because it strikes through small figures.
- Board: one flap per month since 2015, showing mean 21-day volatility. Phones hide the figures; tapping a flap reads it out.
- Navigation: Astryx `TopNav`, with a drawer on narrow screens.
- Motion: flaps turn once on load, 420ms, 28ms apart. The t+1 flaps turn when the model answers. As each block scrolls into view, once: text rises, photos open downward, the seven steps flip in order, feature rows enter from the left. Reduced motion shows everything in place.
- Data sections: current price and volatility, risk class meanings, and test-set accuracy. Every figure is computed from the live or stored data; accuracy is always shown next to the naive baseline.
- Scrolling: Streamlit embeds the app with `scrolling="no"`, so pages must scroll inside the `AppShell` content area. A page that scrolls the document cannot be moved by touch.
- Copy: only facts the project states or its data shows.

## Do's and Don'ts
- Do keep risk tints out of decoration.
- Do state units: MAE and RMSE are on the scaled 0 to 1 range.
- Don't add stat-card rows; put the number in the sentence or on the chart.
