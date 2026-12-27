# OrangeHRM QA agent

A Claude Code agent that tests OrangeHRM on the web and on Android, and keeps everything it learns in this repo. It is a learning project: it uses the public OrangeHRM demo and test data only.

The agent prepares, runs and records tests. A person signs in, decides, and gives the final sign-off.

## Set up a clean Windows machine

Run these in PowerShell. Open a new window after installing, so the new programs are found.

1. Install the programs:

   ```powershell
   winget install -e --id Git.Git
   ```
   ```powershell
   winget install -e --id OpenJS.NodeJS.LTS
   ```
   ```powershell
   winget install -e --id Microsoft.OpenJDK.17
   ```
   ```powershell
   winget install -e --id Google.PlatformTools
   ```
   ```powershell
   winget install -e --id Anthropic.ClaudeCode
   ```

2. Install Maestro, the tool that drives the phone. Follow the Windows steps in the [Maestro install guide](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli), and add its `bin` folder to `PATH`.

3. Check that each command prints a version. Node must be 22 or newer and Java 17 or newer.

   ```powershell
   git --version; node --version; java -version; adb --version; maestro --version
   ```

4. Clone this repo, open a terminal in its folder, and set your own Git name and email for it.

5. Create the file `.env.qa` in the repo folder. It is ignored by Git and the agent may not read it. It needs one line:

   ```
   QA_ENV=demo
   ```

   If a flow ever needs another value, give it a name that starts with `MAESTRO_`. Maestro reads only those.

6. Run the checks:

   ```powershell
   npm test
   ```
   ```powershell
   node tools/qa.mjs validate
   ```

## Set up the phone

1. In Settings, tap **Build number** seven times. This turns on Developer options.
2. In Developer options, turn on **USB debugging**.
3. Connect the phone with a data cable and tap **Allow** on the phone.
4. Install **OrangeHRM Open Source** from the Play Store. Enter the demo address from `APP.md` and sign in.
5. The phone should be listed as `device`:

   ```powershell
   adb devices -l
   ```

6. Run the read-only smoke flow. It opens two screens and changes nothing. Its output appears when it ends, after about a minute.

   ```powershell
   node tools/qa.mjs run-flow maestro/common/smoke-leave-and-time-screens.yaml
   ```

## Daily use

1. Start the agent in the repo folder. The first time, approve the `maestro` server from `.mcp.json`.

   ```powershell
   claude --agent qa-orangehrm
   ```

2. Say `resume`, or name a feature: `LOGIN`, `PIM`, `LEAVE` or `ATT`.
3. Sign in on the website and in the app when the agent asks. It never types passwords on the demo.
4. Work through the feature: requirements, questions, scenarios, test runs, bugs, retests, recommendation.
5. Open `features/<KEY>/report.html` in a browser to read the results.
6. At the end, ask the agent to stop the session. It saves its state and lists unsaved work.

## Commands

Run each one as `node tools/qa.mjs <command>`.

| Command | What it does |
|---|---|
| `status <KEY>` | Shows where a feature stands and what comes next |
| `new-feature <KEY>` | Creates the feature folder and its branch `qa/<KEY>`. `main` needs a commit first |
| `claim <KEY> --by <name>` | Makes you the owner. `--force` takes over from someone else |
| `handoff <KEY> --by <name>` | Releases the feature for the next person |
| `bug <BUG-ID> --by <name>` | Updates a bug with `--status`, `--version` or `--note` |
| `build-tracker <KEY>` | Rebuilds `tracker.html`, the flat list of scenarios and bugs |
| `report <KEY>` | Rebuilds `report.html`, with one section per layer |
| `stale` | Counts facts not confirmed for 14 days. `--list` shows them, `--only <screen>` filters |
| `run-flow <flow.yaml>` | Runs a saved Maestro flow, on the demo only |
| `validate` | Checks all data, evidence and links, and scans for secrets |
| `lint` | Checks the skills and the agent. `--require-all` also demands all 13 skills |
| `sync` | Lists unsaved work. `--commit` saves it, `--push` shares it |

## Hand over to another person

1. The current owner fills in `features/<KEY>/HANDOFF.md`: where it stands, test data, next steps. No passwords.
2. The owner runs `validate`, `report <KEY>` and `handoff <KEY> --by <name>`, then `sync --commit` and `sync --push`.
3. The next person checks out `qa/<KEY>`, pulls, creates their own `.env.qa`, runs `claim <KEY> --by <name>`, and says `resume`.

Only one person owns a feature at a time. Shared knowledge in `baseline/` reaches everyone when the feature branch is merged into `main`.

## What protects you

- **Secrets:** Claude is denied access to `.env.qa`, and `tools/guard.mjs` refuses shell commands that name it. `validate` looks for secrets in the repo, and `sync --commit` refuses to save them.
- **Commits:** Claude has to ask before it commits or pushes, and force-pushing is denied.
- **Report:** a Stop hook keeps Claude working until the report is current, but only after scenarios have run on a `qa/<KEY>` branch.
- **Evidence:** `validate` rejects a passed scenario without evidence, and a passed leave or attendance scenario without a matching table of expected and actual values.

These checks catch mistakes. They do not replace reading the changes before you share them.

## When something goes wrong

| Problem | Try this |
|---|---|
| `adb devices` shows nothing | Use a data cable, another USB port, and check USB debugging |
| `adb devices` shows `unauthorized` | Unlock the phone and tap **Allow** |
| `QA_ENV must be demo` | Create `.env.qa` as described above |
| A flow stops at its first step | Check that the app is signed in and the phone is unlocked |
| `no commit yet` from `new-feature` | Make the first commit on `main` |
| Leave or names on the demo changed by themselves | Other people use the demo. Repeat with new `QA_` data |

## Where things are

`APP.md` is the app card, `CLAUDE.md` holds the agent's rules, `baseline/` is what we know about the app, `features/` holds the test work, and `maestro/` and `web/flow-cards/` hold saved paths.
