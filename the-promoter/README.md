# The Promoter

A boxing promoter management game in a single HTML file. Separate from the rest of this repository.

- `The-Promoter-0.2.3-latest.html`: play this one. Open it in a browser.
- `The-Promoter-0.2.2-previous.html`: the version before, unchanged.
- `game/source/base-0.2.2.html`: what 0.2.3 is built from.
- `game/source/cash.*`: budget, wages, letting people go.
- `game/source/ready.*`: title fights, refusal reasons, stamina between rounds.
- `game/tools/`: the build script and the edits to existing game code.
- `source-0.2.2/`: readable source of the earlier layers, for reference.
- `t/`: browser checks (need Playwright).

Build (Python 3 and Node), from this folder:

    python3 game/tools/build-cash.py

It writes `game/The-Promoter-Streamlined.html`, identical to the latest file, and `game/build/test.html` for the checks:

    node t/func.js rules
