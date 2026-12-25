---
name: PTRO Volatility Forecasting
description: PTRO volatility on an old exchange board
colors:
  green: "#0A5D46"
  risk-low: "#07402F"
  risk-medium: "#BFE4CD"
  risk-high: "#FFC83D"
  risk-extreme: "#D8391B"
  lime: "#CDEA6D"
  mist: "#E3F3EA"
  surface: "#FFFFFF"
  ink: "#062E23"
  ink-secondary: "#3D6456"
  series-1: "#0E7A5C"
  series-2: "#D0661B"
  series-3: "#3F6FC4"
typography:
  body:
    fontFamily: "Sofia Sans Variable, system-ui, sans-serif"
  display:
    fontFamily: "Sofia Sans Extra Condensed Variable, Arial Narrow, sans-serif"
---

# Design System: PTRO Volatility Forecasting

## Overview
Every page is the same old exchange board. Ringkasan is the wall you walk up to; the four data pages are the desk beside it, denser and quieter. Light only. Components come from Astryx (`@astryxdesign/core`), themed in `Tugas_Final/app/frontend/src/theme.ts`; shared tokens sit in `:root` in `src/styles.css`.

## Colors
- Board green is the exact green of the Petrosea logo. The logo sits on a white plate.
- Dark green, pale green, amber and red mean low, medium, high and extreme risk. Amber and red appear nowhere else. Risk always carries a name as well.
- Lime marks the current page, actions, and tomorrow (the unknown return, the final step).
- Chart series have a fixed order: green, orange, blue. Checked for color-vision separation on white and on mist.
- Behind chart lines, risk uses light tints; the solid flap color sits in the labelled tabs at the right edge.

## Typography
Sofia Sans for text and data, tabular figures, Indonesian number and date formats. Sofia Sans Extra Condensed for flaps, headings and large figures.

## Layout
A top bar on every page, with a drawer on narrow screens. Each data page opens with a green band: title in flaps, one explanation, one main reading at the right. Below it, one topic per section: heading and note in a 3-part column, content in a 9-part column, 1440px at most. Grounds alternate white and mist through straight 72px gradients. No cards. Below 1100px sections stack; wide tables scroll sideways on phones.

## Components
- `Band`: page head with `Digits`, which stay blank until data arrives.
- `Window`: the last 21 returns as flaps. The oldest is dashed (drops out), 20 are solid (known), tomorrow is lime. Below it, the real arithmetic of the forecast.
- `Compare`: test error of the LSTM beside simple guesses, bars from zero.
- `ChartPanel`: heading, note, controls, chart, and a table view of the same data.
- `LineChart`, `Histogram`, `DensityChart`: SVG with pointer and arrow-key readouts.

## Motion
On data pages only new values move: digits turn once when they arrive, and the t+1 point fades in. Titles do not turn there. Buttons scale to 0.97 on press. Reduced motion removes movement.

## Landing
Ringkasan (`src/Landing.tsx`, `src/landing.css`).
- Color: Petrosea green, then white and pale green grounds. On the board, dark green, pale green, amber and red mean low, medium, high and extreme risk; amber and red appear nowhere else. Lime marks actions and the last step. The board always has a legend with names and limits.
- Photos: Petrosea's own operations only, in `src/photos/`, credited in the footer. They were taken from petrosea.com and are copyright PT Petrosea Tbk. Sources: `tambang` 2024/10/Slider-Homepage-1_.jpg, `truk` 2019/03/mining-detail.jpg, `batubara` 2019/04/investor-banner-2.jpg, `pusat-operasi` 2024/10/Slider-Homepage-2_update.jpg, all under petrosea.com/wp-content/uploads/.
- Section changes: a straight top-to-bottom gradient (`Blend`) from one ground to the next, 112 to 208px tall. No text sits on it.
- Type: Sofia Sans Extra Condensed on flaps, headings and facts; Sofia Sans for text.
- Flaps: the title is 2 rows of 16, or 4 rows of 11 on phones. The hinge line appears only on large flaps, because it strikes through small figures.
- Board: one flap per month since 2015, showing mean 21-day volatility. Phones hide the figures; tapping a flap reads it out.
- Motion: flaps turn once on load, 420ms, 28ms apart. The t+1 flaps turn when the model answers. As each block scrolls into view, once: text rises, photos open downward, the seven steps flip in order, feature rows enter from the left. Reduced motion shows everything in place.
- Data sections: current price and volatility, risk class meanings, and test-set accuracy. Every figure is computed from the live or stored data; accuracy is always shown next to the naive baseline.
- Scrolling: Streamlit embeds the app with `scrolling="no"`, so pages must scroll inside the `AppShell` content area. A page that scrolls the document cannot be moved by touch.
- Copy: only facts the project states or its data shows.

## Do's and Don'ts
- Do keep risk tints out of decoration.
- Do state units: MAE and RMSE are on the scaled 0 to 1 range.
- Don't add stat-card rows; put the number in the sentence or on the chart.
