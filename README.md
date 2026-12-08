# Colin’s Cook Book

A static recipe collection for GitHub Pages. Browse and search recipes, open their ingredients and directions, and add or edit recipes in the browser.

## Run locally

Run `python3 -m http.server 3000` in this directory, then open `http://localhost:3000`.

## Publish with GitHub Pages

1. Put the files in this directory, including the `assets` folder, at the root of your GitHub repository.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, then pick your default branch and **/ (root)**. Save and use the site link GitHub provides.

## Publish recipe changes

**Add recipe** and **Edit recipe** save on the current browser. To share your changes across devices, choose **Download recipes for GitHub** at the bottom of the site. Upload that `recipes.json` to the repository root to replace the existing file and commit the change. GitHub Pages will republish the collection. Open the latest published site before editing on another device so its download starts with the current collection. If you edit from multiple devices at once, review the exported file against the repository before replacing it.
