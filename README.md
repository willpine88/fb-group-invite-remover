# fb-group-invite-remover

Bulk-Remove Pending Facebook Group Invites

A small browser-console script that cancels the pending "invited to join" entries
in a Facebook group you administer. Useful when a glitch (or an accidental bulk
invite) sent group invitations to many friends and you want to withdraw them.

> You must be an **admin** of the group. The script only acts on the
> **"Invited to join"** list, so it never touches real members.

---

## Why a simple "auto-click" loop is not enough

Facebook only opens the member **"..." (Member actions menu)** in response to a
trusted action, and once you remove someone, their row **stays in the list until
you reload** — and that row's menu can no longer be opened.

Because of this, the script:

- remembers every person it has already handled (by their profile link),
- skips already-removed rows and moves down to the next person,
- pauses between every click and between every person to avoid Facebook's
  anti-spam throttling.

---

## How to run

1. Open your group → **People** tab.
2. Set the status filter to **"Invited to join"**. You should now see a list of
   names each showing `Invited by <you> … ago`.
3. Open the browser **Console**:
   - Windows/Linux: `F12` or `Ctrl+Shift+J`, then click the **Console** tab.
   - Mac: `Cmd+Option+J`.
4. If Facebook shows a self-XSS warning, type `allow pasting` and press Enter.
5. Open `fb-group-invite-remover.js`, copy **all** of it, paste into the Console, press Enter.
6. Watch the counter: the console prints `… removed: 1`, `2`, `3`, …

To stop at any time, just reload the page.

---

## Doing it in batches (recommended)

Facebook limits how many admin actions you can do in a short window. Each run is
therefore capped (default **40** people) and paced.

When a run finishes and invites still remain:

1. **Reload** the page.
2. Set the **"Invited to join"** filter again.
3. Paste and run the script once more.

After each reload the people you already removed are gone, so the list keeps
getting shorter until it is empty.

If you see **"Something isn't working…"**, Facebook is temporarily throttling
you. Stop, wait several minutes (or a few hours / the next day if it persists),
then continue. Nothing is lost — the remaining invites stay in the list.

---

## Tuning (optional)

Open `fb-group-invite-remover.js` and edit the values at the top:

| Setting     | Default | Meaning                                            |
|-------------|---------|----------------------------------------------------|
| `LIMIT`     | `40`    | Max people removed per run. Set to `3` to test.    |
| `DELAY_MIN` | `2500`  | Min pause **between people** (ms).                 |
| `DELAY_MAX` | `4000`  | Max pause **between people** (ms).                 |
| `STEP_MIN`  | `800`   | Min pause **between clicks** for one person (ms).  |
| `STEP_MAX`  | `1500`  | Max pause **between clicks** for one person (ms).  |

If you ever get throttled, raise the delays (e.g. `DELAY_MIN = 4000`,
`DELAY_MAX = 7000`) and run smaller batches.

**Tip:** For the very first run, set `LIMIT = 3` to confirm it removes exactly
3 invites correctly, then change it back to a larger number.

---

## Console output

- `… removed: N` — a pending invite was successfully cancelled.
- `✅ No more invites in the current list.` — nothing left to remove in the
  loaded list (reload + re-filter to be sure none remain).
- `⛔ Facebook is temporarily blocking actions.` — throttled; pause and retry later.
- `=== RUN FINISHED. Removed: N ===` — the run hit its `LIMIT` or finished.

---

## Notes & safety

- Works only while you stay on the group's **People → "Invited to join"** view.
- The script reads the page and clicks the same buttons you would click by hand;
  it does not send data anywhere.
- Removing an invite is reversible — you can always invite the person again later.
- If Facebook changes its interface, button labels (`Member actions menu`,
  `Remove invitation`, `Confirm`) may change and the script would need updating.
