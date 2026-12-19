---
name: Our Christmas Tree
description: A shared holiday guestbook that turns wishes into gifts on a three-dimensional evergreen.
colors:
  forest: "#285d43"
  forest-dark: "#193f2e"
  forest-light: "#e7eee6"
  ground: "#f6f7f2"
  paper: "#fffefa"
  ink: "#23322a"
  muted: "#68756c"
  line: "#dfe5dc"
  cranberry: "#a63e3e"
  gold: "#b48b3b"
  gift-red: "#b8423c"
  gift-gold: "#d2ad54"
  gift-blue: "#375f9b"
  gift-rose: "#a65368"
  ribbon: "#f1dda3"
typography:
  headline:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "clamp(30px, 3.3vw, 43px)"
    fontWeight: 650
    lineHeight: 1.08
    letterSpacing: "-0.045em"
  body:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, sans-serif"
    fontSize: "13px"
    fontWeight: 650
rounded:
  sm: "8px"
  md: "14px"
  lg: "22px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.forest-dark}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    height: "49px"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.forest-dark}"
    rounded: "{rounded.sm}"
    height: "42px"
---

# Design System: Our Christmas Tree

## Overview

**Creative North Star: "A wish, wrapped in evergreen"**

The interface is a familiar shared guestbook, not a dashboard. Warm paper and quiet evergreen surfaces keep the writing task clear; the three-dimensional tree and small wrapped gifts provide the seasonal character. The experience is calm and welcoming, with conventional controls and a clear reading order.

The tree is the central artifact rather than a decorative banner. A guest can see the empty tree, leave a short wish, and understand that it will join the shared collection. The same layout puts the form beside the tree on wide screens and below it on narrow screens.

**Key Characteristics:**
- A real interactive 3D evergreen with gift boxes, lights, and a star.
- Legible, familiar guestbook controls.
- Restrained seasonal color around warm neutral surfaces.

## Colors

Evergreen anchors the interface, while warm neutrals preserve legibility and a restrained mix of traditional gift colors adds variation to the tree.

### Primary
- **Forest:** Used for the tree, brand mark, and primary action.
- **Forest Dark:** Used for high-priority text and the primary submit button.

### Secondary
- **Cranberry and Gold:** Seasonal accents for small details, stars, and gift ornament.

### Neutral
- **Ground and Paper:** Soft page background and clean form/card surfaces.
- **Ink and Muted:** Primary reading text and supporting copy.
- **Line:** Quiet boundaries between cards, fields, and list items.
- **Gift Red, Gift Gold, Gift Blue, and Gift Rose:** Rotating gift-box colors; pale ribbon contrasts against each box.

**The Tree-First Rule.** Keep the evergreen and its gifts as the expressive center; controls remain conventional and easy to scan.

## Typography

**Display Font:** Aptos (with Segoe UI and Helvetica Neue fallbacks)
**Body Font:** Aptos (with Segoe UI and Helvetica Neue fallbacks)
**Label Font:** The same sans-serif family, with stronger weight for control labels.

**Character:** Compact, contemporary sans-serif typography keeps the page friendly and direct. Weight and spacing establish hierarchy without relying on novelty display lettering.

### Hierarchy
- **Headline:** A responsive page title with tight tracking.
- **Title:** Clear section and panel headings.
- **Body:** Comfortable line-height for the form, messages, and explanatory copy.
- **Label:** Short, distinct form labels and metadata.

## Layout

The page uses a centered, wide container. On desktop, the tree stage takes the larger left column and the message form occupies a narrower right column. Below the tablet breakpoint, the tree and form stack in that order. The gifts list follows both, keeping the live artifact and the contribution flow ahead of the archive.

The header stays compact, with the tree name at left and the sharing action at right. Generous gaps separate major regions; tighter spacing groups labels, fields, and message metadata. On small screens the share action becomes an icon button while its accessible label remains available.

## Elevation & Depth

Depth comes primarily from the 3D scene, tonal surfaces, and fine borders. Cards use a soft ambient shadow; the message dialog receives a stronger shadow against its darkened backdrop. Avoid adding elevation to every surface.

### Shadow Vocabulary
- **Panel:** A soft, broad shadow that separates the writing surface from the page.
- **Dialog:** A deeper shadow that makes the focused message feel temporarily foregrounded.

## Shapes

The interface pairs gently rounded fields and buttons with larger rounded panels. Borders are thin and low-contrast, not heavy outlines. The 3D tree uses layered tapered forms; every gift is a small box with a contrasting ribbon.

## Components

### Buttons
- **Primary:** Forest-dark fill for adding a gift; the label stays direct and action-oriented.
- **Secondary:** Paper surface with a restrained border for sharing.
- **Hover / Focus:** A slight lift on hover and a visible gold focus outline for keyboard users.

### Cards / Containers
- **Tree stage:** A softly tinted panel that contains the canvas, gift count, interaction hint, and quiet footer.
- **Message panel:** A paper surface with a subtle shadow; its form remains the clearest next action.

### Inputs / Fields
- **Style:** White fill, quiet border, readable labels, and a resizable message area.
- **Focus:** A forest-tinted border and gentle outer ring.
- **Error / Success:** Inline feedback stays adjacent to the submit action and is announced to assistive technology.

### Navigation
- **Header:** A compact tree mark and name at left; one clearly labeled share action at right.

### Gift Boxes
- **Tree gifts:** Three-dimensional boxes are positioned on the tree and can be selected to read their messages.
- **Gift list:** A small CSS gift swatch gives each message a recognizable color cue and opens the same reading dialog.

## Do's and Don'ts

### Do:
- **Do** keep the tree, gifts, and contribution form in the first-use path.
- **Do** preserve a clear empty state, loading feedback, and recoverable errors.
- **Do** keep the gift message readable outside the 3D canvas as well.

### Don't:
- **Don't** replace the chosen familiar guestbook direction with an experimental mosaic.
- **Don't** use the tree as a static hero image in place of the interactive 3D scene.
- **Don't** imply that the current MVP has moderation, accounts, or a public deployment.
