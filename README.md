# Debug Quest: The Missing Number

An interactive **3D first-person** Java debugging adventure for Grade 10 and AP Computer Science A learners, set inside a fictional NVIDIA AI chip factory.

## 3D First-Person Controls

- **Walk & Strafe:** `W` / `A` / `S` / `D` or `Up` / `Down` arrows (touch directional pad on mobile)
- **Look Around:** Drag with mouse, `Left` / `Right` arrows, `Q` / `E`, or toggle *Lock Mouse* for FPS pointer lock
- **Open Terminal:** Walk up to any unlocked bay console and press `F` (or click the 3D console / bottom-dock terminal button)
- **Quick Travel & Accessibility:** Use the bottom zone chips (`1–5`) to move directly in front of an unlocked console, press `H` to hide/show the bottom dock, or switch to **2D Map** anytime for a simplified schematic view

## Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
3. Run the unit test suite:
   ```bash
   npx --yes tsx --test src/tests/runner.test.ts src/tests/missions.test.ts src/tests/collision3d.test.ts
   ```
4. Build for production:
   ```bash
   npm run build
   ```

## How Code Execution Works (Supported Java Subset)

This prototype uses a dedicated client-side **Java practice runner: supported subset** (`src/runner/javaRunner.ts`) with a tokenizer, recursive-descent AST parser, and step-limited interpreter. It **does not** use `eval`, `new Function`, or hardcoded text matching—different valid Java implementations (such as `while` loops, enhanced `for (int x : arr)` loops, ternary expressions, or `Math.min`) pass if their logic is correct.

### Supported Syntax
- Primitive & array types: `int`, `boolean`, `double`, `String`, `int[]`, `boolean[]`
- Control flow: `if` / `else`, `for`, enhanced `for (type x : arr)`, `while`, `do ... while`, `break`, `continue`, `return`
- Expressions & operators: arithmetic (`+`, `-`, `*`, `/`, `%`, integer division truncation), comparisons (`<`, `<=`, `>`, `>=`, `==`, `!=`), logical (`&&`, `||`, `!`), compound assignments (`+=`, `-=`, `*=`, `/=`, `%=`), `++` / `--`, ternary (`?:`), `arr.length`, `new int[]{...}`, `new int[size]`, `Math.min`, `Math.max`, `Math.abs`

### Known Limitations
- Standard library classes outside `Math.min`, `Math.max`, `Math.abs` (such as `ArrayList`, `Scanner`, or `System.out.println`) are not supported in the browser subset runner.
- Each test case is capped at 12,000 execution steps to safely stop infinite loops without freezing the browser.
- Oral or written reflections are saved locally for self-review or discussion with a teacher/peer; the app does **not** automatically assess explanations.
- The **Ask a peer or teacher** box provides a copyable prompt and does **not** connect to a live messaging service.
- No live AI assistant is enabled by default; all hints and diagnostics are deterministic and local.

## Privacy & Fictional Setting

- All code edits, mission logs, and reflection notes are stored locally in browser `localStorage` and can be erased anytime via **Clear Progress**.
- No user accounts, tracking analytics, or external API calls are used.
- The AI chip factory, Blackwell-inspired GPU assembly, cooling thresholds, and spy story are purely fictional educational framing and do not represent NVIDIA’s real facilities, hardware specifications, or manufacturing processes.
