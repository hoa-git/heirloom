# Heirloom

A shared family recipe box. Photograph the handwritten cards a grandparent left behind, type each one up beside its
photo, write down the story that goes with it, invite relatives to correct the cards and add what they remember,
then print the family cookbook. Built on **AWS Amplify Gen 3** (managed Postgres, Better Auth sign-in, Data API,
row level security), entered in the AWS *Amplify Your Ideas* competition, category **Personal expression**.

Live app: https://heirloom.amplify.app · Look inside a [sample box](https://heirloom.amplify.app/demo), no account needed · A card shared by link: [Pound Cake](https://heirloom.amplify.app/s/0fea76d0-54f3-44f0-8f0f-87d949a561c9)

## What it does

| | |
|---|---|
| Capture | Photograph the front and back of a card on a phone. The browser rotates it, downscales it and can **lift faded ink** (a brightness curve that darkens pencil and old ink without recolouring the paper). No upload service: the JPEG goes into Postgres under a size check, with a small thumbnail for the grid. |
| Transcribe | Type the card beside its photo (zoom for bad handwriting). The handwriting is kept; the typed text becomes searchable (Postgres full text search). |
| Family | The creator is the box's **keeper** and makes 8-character invite codes (valid 14 days). Relatives join as **relatives**: they can read every card, correct transcriptions and add memories; only a card's author or a keeper can remove it. |
| Share | Share one card by an unguessable link. A signed-out visitor sees that card's text and front photo, nothing else in the box. Stop sharing and the link dies. |
| Print | A print stylesheet turns the box into a cookbook: cover, dedication, contents, one recipe per page with the handwritten card and the family's memories. "Save as PDF" in the print dialog makes the file. |

## How it is built

```
Browser (Vite + React SPA)
   │  publishable key + user JWT
   ▼
Amplify Gen 3 backend ── Better Auth (email + password)
   │                     Data API (PostgREST) ──► Postgres
   │                                               ├─ boxes, box_members, invites, cards, memories
   │                                               ├─ row level security on every table
   │                                               └─ private.my_box_ids() (security definer) so
   │                                                  members see each other without policy recursion
   ▼
Amplify Hosting (spa_fallback for deep links)
```

* **Security lives in the database.** Every table has `grant`s for exactly the columns a role may write and one RLS
  policy per operation. Joining a box is `rpc('join_box')`, a definer function that checks the code and adds only the
  caller; invite codes themselves are never readable by non-keepers. A shared card is read through
  `shared_card(token)`, which returns only that card's text and front photo. See
  `migrations/20261218003121_family_recipe_boxes.sql`.
* **Tests run as real users through the Data API**, never as SQL (SQL bypasses RLS): `test/rls.test.mjs` (keeper,
  cousin, stranger, signed-out visitor) and `test/e2e.mjs` (the whole family flow in Chrome, desktop and phone sizes,
  plus the error states: a wrong or expired invite code, a link that was unshared, and going offline).
* **The sample box at `/demo` is static.** `src/demo.ts` bundles the five cards from `demo/`, shown with the same
  components a real box uses. `test/demo.mjs` fails if that page ever calls the backend.

## Run it locally

Needs Node 22.12+, Docker, and AWS CLI 2.44+ (it has `aws amplifygen3`). No AWS account is needed for local work.

```bash
npm install
aws amplifygen3 local run        # Postgres + auth + Data API in Docker, applies migrations, starts Vite
npm run test:rls                 # in a second terminal, with the stack running
npm run test:demo                # needs Google Chrome installed
npm run test:e2e                 # the same
```

Sign-up emails on the local stack land in Mailpit (`http://localhost:8025`).

### Demo box

`npm run demo:seed` signs up two demo users (Nora, the keeper, and her cousin Ben) and fills a box with five real
1950s recipe cards from Wikimedia Commons, transcribed in `demo/cards.json`. Sign in as `nora@example.test` with
password `demo-recipe-box-2027` (local only; a hosted seed takes `DEMO_PASSWORD` from the environment).

## Deploy

```bash
export AWS_PROFILE=<profile> HEIRLOOM_AWS_ACCOUNT=<12 digit account id>
tools/deploy.sh                                   # preview: lint, build, deploy, then RLS + e2e tests against it
CONFIRM_PRODUCTION=yes tools/deploy.sh production
```

The script uses whatever credentials the AWS CLI resolves and refuses to run if they belong to another account.
Under the hood it is `aws amplifygen3 deploy --env <env>`.

## How AI was used

Built with Claude Code using the **AWS Amplify skill from the Agent Toolkit for AWS**
(`aws agent-toolkit add-skill --skill-name aws-amplify`), which supplied the Gen 3 commands, the migration rules
and the row level security patterns this app follows. The app itself makes no AI calls: nothing about a family's
recipes leaves its box.

```
$ aws agent-toolkit list-installed-skills
{
    "skills": [
        {
            "agent": "Claude Code",
            "name": "aws-amplify",
            "path": "~/.claude/skills/aws-amplify/SKILL.md"
        }
    ]
}
```

## Cost to run

Measured on 2026-12-26, five days after production went live: AWS bill $0.00 for the month, 0.60 BCU-hours used by
preview and production together (hosted test runs included), production database 10 MB with the five demo cards.
Amplify Gen 3 Basic plan is free (25 apps, 2 backends, 1 GB database and 100 BCU-hours per backend) and pauses
instead of billing overage; the backend sleeps when idle. Photos live in Postgres at about 150 to 400 KB each, so a
200-card box is roughly 60 MB.

## License

Code: MIT. The recipe card scans in `demo/cards/` are CC BY-SA 4.0 by their Wikimedia Commons authors; see
`demo/CREDITS.md`.
