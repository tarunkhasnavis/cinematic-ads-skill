# Publishing this package

The prepared package is local. A GitHub repository has not been created or pushed, and the article has not been posted to X.

## GitHub

1. Choose the GitHub owner and visibility. The suggested repository name is `cinematic-ads-skill`. Review the included MIT license before making the repository public.
2. Create an empty repository and push the committed source. Do not add `node_modules`, browser profiles, `.env` files, frame caches or private product assets. The included example exports are intentional demo artifacts.
3. Set the pushed release branch as the repository's default, or rename it to `main` as part of publication. The local preparation uses a `codex/` branch.
4. Check the README, article, relative links, videos and skill folder in GitHub. To make videos visible inline in GitHub prose, upload the supplied example MP4 through GitHub's editor and use the resulting attachment URL; ordinary MP4 links remain usable as downloads.
5. Replace the local installation source in shared copy with the actual repository, for example `npx skills add OWNER/cinematic-ads-skill --skill cinematic-html-decks`. `OWNER` is a placeholder, not an existing repository claim.

If using the GitHub CLI, this command **creates and pushes a public repository** and should only be run when you intend to publish:

```bash
gh repo create cinematic-ads-skill --public --source=. --remote=origin --push
```

For a downloaded ZIP without `.git`, initialize a repository and make a commit first. The ZIP contains source and demos, not local Git history. See [GitHub CLI documentation](https://cli.github.com/manual/gh_repo_create).

## Article

The complete draft is `article/from-product-to-motion-ads.md`. Its format follows the supplied reference: a personal introduction, a visual example, numbered practical steps, and a reusable brief. Its wording and examples are original.

For an X Article or blog:

1. Paste the article body, preserving headings, code and the preset table. The short launch post is in `article/launch-post.md`.
2. Attach `exports/stillroom-x-square.mp4` after the Stillroom introduction. Optionally attach your approved Cashew Ad 1 clip near the introduction and a fixed-copy Cashew clip near step 3. Cashew media is not bundled in the public package.
3. Replace repository-relative links with the actual published GitHub URLs. Keep the links to the reference article, Brace and official platform guidance.
4. Upload the portrait examples beside step 6 if the publishing surface supports multiple videos. Use the included posters as cover images where useful.
5. Review the final mobile layout and all code blocks. Publishing the article and publishing ad campaigns are separate actions.

There are no speed, conversion or revenue claims in this draft. The documented results concern creative iteration and local file export. Update the platform guide when specifications change.
