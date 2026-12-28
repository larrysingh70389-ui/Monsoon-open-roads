# Set up and deploy from an Android phone

Everything here works in Chrome, with no computer. In this package:

- `dist-single/index.html`: the finished game in one file. Use it for route A.
- `dist/`: the finished game as separate files.
- everything else: the full source. Use it for route B.

These steps follow GitHub's website as of 2026. They have not been tried on a phone by the author, so a button may sit in a slightly different place.

## First: unpack the ZIP

Open the **Files** app, go to Downloads, tap `monsoon-open-roads-v1.2.0.zip`, then **Extract**. The ZIP itself is also needed for route B, so keep it.

## Route A: get the game online (about 5 minutes)

1. Sign in at github.com. Tap **+**, then **New repository**.
2. Name: `monsoon-open-roads`. Choose **Public**. Tick **Add a README**. Tap **Create repository**.
3. Tap **Add file**, then **Upload files**. If you cannot see it, open Chrome's menu and tick **Desktop site**.
4. Choose `index.html` from the extracted `dist-single` folder. Tap **Commit changes**.
5. Open **Settings**, then **Pages**. Source: **Deploy from a branch**. Branch: **main**. Folder: **/ (root)**. Tap **Save**.
6. Wait one or two minutes and reload that page. It shows your address, normally `https://YOUR-NAME.github.io/monsoon-open-roads/`.

## Route B: the full project, built and tested by GitHub

GitHub's upload page cannot unpack a ZIP and phones cannot upload folders, so this uses a Codespace: a small computer that runs in the browser. Personal accounts get a free monthly allowance.

1. Create a repository as in route A, steps 1 and 2. Use a new name if you already did route A.
2. Upload `monsoon-open-roads-v1.2.0.zip` (the ZIP, not its contents) with **Add file**, **Upload files**. Commit.
3. Tap **Code**, then **Codespaces**, then **Create codespace on main**. Wait for the editor to load.
4. Open the terminal: menu (three lines), **Terminal**, **New Terminal**. Paste these lines one at a time:

```
unzip -q monsoon-open-roads-v1.2.0.zip
rm -rf monsoon-open-roads/.git monsoon-open-roads-v1.2.0.zip
cp -a monsoon-open-roads/. .
rm -rf monsoon-open-roads
npm ci
npm run typecheck
npm test
npm run build
```

   `npm test` should end with `pass 146` and `fail 0`.

5. In the repository, open **Settings**, **Pages**, and set Source to **GitHub Actions**.
6. Back in the Codespace terminal:

```
git add -A
git commit -m "Monsoon: Open Roads 1.2.0"
git push
```

7. Open the **Actions** tab. When "Test, build and deploy to GitHub Pages" is green, tap it. The deploy step shows the address.
8. Stop the Codespace so it does not use your allowance: github.com/codespaces, three dots, **Stop codespace**.

If the push is refused with a message about workflows, tap **Allow** when GitHub asks for permission and push again.

## Check it on your phone

1. Open the address in Chrome, tap **Start driving**, hold the phone sideways.
2. **Settings > Graphics > Performance readout** shows the frame rate.
3. **Settings > Controls > Tilt**: tilt both ways, reload the page, tilt again.
4. Finish a race, close Chrome, open the game again. Credits should still be there.

## If something goes wrong

| You see | Do this |
|---|---|
| 404 at your address | Wait two minutes. Then check Settings > Pages is set as above and the repository is public. |
| "This browser cannot draw the game" | Update Chrome from the Play Store. |
| "Drawing without the graphics chip" | Chrome Settings: turn hardware acceleration on. |
| Tilt does nothing | Use the https address. Tap the icon left of the address, Permissions, allow Motion sensors. |
| Stutter or heat | Settings > Graphics: Battery saver on, or a lower quality. |
| Old version after an update | Close the tab, wait 10 minutes, open it again. |
