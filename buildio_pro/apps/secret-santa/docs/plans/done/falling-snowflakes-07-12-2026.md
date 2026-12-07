---
model: gpt-6.2-sol
last-updated: 07-12-2026
user: varunteja
---

# Falling snowflakes in Secret Santa

- [x] Mount one decorative snowfall layer in the Secret Santa layout so the effect stays consistent between the home screen and rooms. Use a small, fixed set of flakes with CSS animations and fewer flakes on narrow screens. Keep the layer out of the accessibility tree and let taps, scrolling, and clicks pass through. Layer it below dialogs and the floating chat.
- [x] Add a **Snowfall** toggle to the app’s controls and remember the choice locally. Snowfall starts enabled for visitors who allow motion. The system reduced-motion setting takes precedence, and turning snowfall off removes the animation immediately. The music control works independently.
- [x] Verify animation, keyboard access, saved preferences after reload, and reduced-motion behavior. Check readability in light and dark mode and confirm that snow does not interfere with controls, scrolling, or dialogs on mobile.
