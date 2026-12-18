# Deeper: take it apart to understand it

A phone-first 3D learning site for **ConstructEd 2026**. Each world starts from something you have seen in real life, then shows the science hiding inside it. Tap any part and it **teaches first, in plain words**, then asks one quick question. An "understanding map" tracks what you have really understood.

| World | Real scene | What it teaches |
|---|---|---|
| **Biology · Skin** | A real anatomy model of skin you can pull apart layer by layer | The 10 parts of skin: epidermis, dermis, fat, vessels, nerves, sweat glands, hair, follicle, goosebump muscle |
| **Maths · Calculus & the almighty formula** | A footballer volleys a ball up the pitch | Quadratics, the quadratic ("almighty") formula, the derivative as speed, max point where h′ = 0, the second derivative as gravity |
| **Chemistry · Salt in water** | A spoon of salt poured into a glass, then a ×10,000,000 dive into one grain | Ionic lattice, Na⁺ and Cl⁻, polar water, dissolving, and why the salt did not "melt" or "disappear" |

## Run it

It is plain HTML and ES modules, with no build step. Serve the folder with any static server:

```
python3 -m http.server 8000
# open http://localhost:8000/#skin   (or #kick, #salt)
```

## How it is built

- **three.js 0.170** (vendored in `vendor/`), with OrbitControls, GLTFLoader and RoomEnvironment.
- `js/app.js`: one engine for every world. It handles orbit, pull-apart and tap-to-learn for models, and Play, a time slider, a live formula readout and a follow camera for scenes.
- `js/worlds/*.js`: each world is data plus a `build()` function: parts, plain-words lessons, checks, and a time-driven `update(t)` for scenes.
- Models ship as `{"glb": base64}` JSON with textures as separate JPGs. The pages run under a strict content-security policy with no WebAssembly and no data: or blob: fetches, so this keeps them loading everywhere.

## Credits and licences

3D models (from Sketchfab, used under their licences):

- "Anatomy of the skin" by E-learning UMCG, **CC BY-NC-SA 4.0** (converted, simplified, recoloured)
- "Cristiano Ronaldo – 3D Rigged" by amirata_3201, CC BY 4.0 (sponsor and league logos removed from the shirt; posed in code)
- "Soccer Ball" by al0sral0, CC BY 4.0
- "Soccer Field" by Tiko, CC BY 4.0
- "Glass of water with 2 ice" by Kenniuuu, CC BY 4.0 (ice and straw removed)
- "CC0 - Salt Package" by plaggy, CC BY 4.0
- "Spoon" by Sid Weston, CC BY 4.0

Because the skin model is NC-SA, this project is **non-commercial**.

Built with the help of AI coding tools (Claude Code), as the hackathon rules allow.

## Evaluation: before/after quiz

Each world has the same 5-question quiz before and after exploring (in `js/quiz.js`). The questions target common wrong ideas (salt "melts", sweat "is cold", negative time). It also asks "how well could you explain this?" (1–5) and records the minutes spent exploring. Nothing is sent to a server. At the end, each tester taps **Send my result** to share a short text (for example over WhatsApp), and **Next person** clears the phone so it can be passed on. The `Code` line (e.g. `00101-11111`) records each question right (1) or wrong (0), before and after.

## Demo videos

`videos/` holds three 1920×1080 demo videos (biology, maths, chemistry), recorded frame by frame from the real app. Their background music is original: it is synthesised from scratch by `tools/music.py` (pads, bass and an arpeggio with echo, a different key and mood per subject), so no samples or licences are involved.
