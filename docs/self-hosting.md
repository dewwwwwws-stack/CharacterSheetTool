# Setting up a group (for the DM)

> **On hold.** The current version keeps characters in your browser and has no button for joining or setting up a group. These notes are kept for when it returns.

The sheet works on its own in any browser: open `CharacterSheet.html` and make a character. Everything is saved in that browser only.

To share characters with your players, so everyone sees the same sheets and live HP updates, your group needs its own free **Supabase** project. You set it up once (about five minutes). Your players just open an invite link.

You don't need to run a server, and the sheet's author never sees your group's data.

## 1. Put the sheet somewhere your players can open it

Use one of these:

- **Use a copy someone already hosts.** If the project publishes a hosted copy (see the README), just use that link.
- **Host your own copy for free.** Upload `dist/CharacterSheet.html` to GitHub Pages, Netlify Drop (drag the file onto app.netlify.com/drop) or any web host.
- **Share the file.** Each player opens their own copy of `CharacterSheet.html`. Invite links still work, but every player has to keep their copy up to date.

## 2. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) and click **New project**. The free plan is plenty for a group.
2. Pick any name and database password, and a region near your players. Wait a minute for it to start.

## 3. Set up the database

1. In the project, open **SQL Editor** and click **New query**.
2. Open [`supabase/schema.sql`](../supabase/schema.sql) from this repository, copy all of it, paste it in, and click **Run**.
3. It should finish with "Success". Running it again later is safe: your characters are kept.

## 4. Connect the sheet

1. In Supabase, open **Project Settings > API Keys** and copy:
   - the **Project URL** (`https://xxxx.supabase.co`, also shown under Project Settings > Data API)
   - the **publishable key** (`sb_publishable_...`). Older projects show an **anon** key (`eyJ...`) instead; either works.

   Never paste the **secret** or **service_role** key into the sheet.
2. Open the sheet. On the login screen, click **Storage**, then **Play with a group**.
3. Paste the URL and key, give the group a name if you like, tick **I'm the DM**, and click **Connect**.
4. Open **DM? Admin panel** and enter the DM PIN you want. **The first PIN entered becomes the DM PIN,** so do this straight away.

The DM panel only appears on a browser connected to a group, and only after **I'm the DM** is ticked in **Storage**. Players never see it. If you connected without ticking it, open **Storage** and tick it there.

## 5. Invite your players

Click **Storage** again and copy the **invite link**. Send it to your players. When they open it, their sheet joins the group, and they can create characters or log in to existing ones.

Anyone with the invite link can **see** the group's characters. Only someone with a character's PIN, or the DM PIN, can **change** them. Treat the link like a group chat invite: share it with your table, not publicly.

## Moving existing characters into the group

Characters made before you set up the group are still in your browser's local storage. To bring them over:

1. Before connecting: **Storage > Download backup**.
2. Connect the group (step 4), and unlock the DM panel once.
3. **Storage > Restore backup** and pick the file.

Each character keeps its PIN.

## How the security works

- PINs are hashed in the browser, and the database stores only a bcrypt hash of that hash. Nobody can read PIN hashes back out, not even someone with the invite link.
- Every save goes through a database function that checks the PIN on the server. A character can be changed with its own PIN or the DM PIN. The DM's files need the DM PIN, and shared files (custom spells, the item catalogue) need the DM PIN or any character's PIN in the group.
- After 10 wrong PINs for the same character within 15 minutes, that character refuses every PIN, right or wrong, for 15 minutes.
- Saves can't silently overwrite each other: if two people save the same file at once, the second one is told to reload.

**Known limits:**

- **Pictures:** tokens and item art can be replaced by anyone with the invite link. Uploads are limited to small images.
- **Dice roll history:** this is open to anyone with the link.
- **Backups between groups:** characters lose their PINs when a backup taken from one group is restored into another. The DM can set new ones from the DM panel.

## Free plan notes

Supabase pauses free projects after a week with no activity. Open the Supabase dashboard and click **Restore** if that happens; nothing is lost. A weekly game keeps it awake.

## Troubleshooting

| What you see | What to do |
|---|---|
| "Connected, but the database is not set up yet" | Run `supabase/schema.sql` (step 3). |
| "The project refused the connection (401)" | Check you pasted the publishable/anon key, not the secret key, and that it's complete. |
| "Not allowed: unlock this character…" | Log in to that character (or unlock the DM panel) before saving. |
| "Too many wrong PINs" | Wait 15 minutes. |
| A player sees no characters | Make sure they opened the **invite link**, not just the plain page. Their Storage button should name your group. |
