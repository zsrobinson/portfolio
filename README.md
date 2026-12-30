# Portfolio

My original portfolio was written with [Hugo](https://gohugo.io/) and used the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme. While this was a great option for me at the time, I wanted to have a little more control over how things looked. Since then, I've learned a lot more about web development and decided to tackle a redesign from scratch. This website uses the content-focused web framework [Astro](https://astro.build/).

## Local Development

| Command                 | Action                                           |
| :---------------------- | :----------------------------------------------- |
| `npm install`           | Installs dependencies                            |
| `npm run dev`           | Starts local dev server at `localhost:4321`      |
| `npm run dev -- --host` | Starts local dev server on all interfaces        |
| `npm run build`         | Build your production site to `./dist/`          |
| `npm run preview`       | Preview your build locally, before deploying     |
| `npm run astro ...`     | Run CLI commands like `astro add`, `astro check` |
| `npm run astro --help`  | Get help using the Astro CLI                     |

## Drafts and Comments

Drafts, their images, and comments are stored as files in an R2 bucket. Drafts are written at `/admin`, and publishing one commits it to this repository. Locally, everything works without any setup except for publishing: the bucket is simulated, `/admin` is open, and signing in to comment uses a stand-in account.

In production, these need to be set up first:

1. A Cloudflare Access application for `zsrobinson.com/admin`. Its audience tag goes in `cloudflare.config.ts`.
2. A GitHub OAuth app with the callback URL `https://zsrobinson.com/api/github`. Its client ID goes in `cloudflare.config.ts`, and its client secret is the `GITHUB_CLIENT_SECRET` secret.
3. A fine-grained GitHub token that can read and write the contents of this repository, as the `GITHUB_TOKEN` secret.

## License

All rights are reserved for the content of this portfolio; please do not use it in ways that do not constitute fair use. If you use the content of this portfolio in any derivative works, I'd ask that you give proper attribution by linking back to the original article. The "content of this portfolio" refers to any files stored under `./src/content/posts` in this repository, or any articles on deployments of this portfolio (such as on [`zsrobinson.com`](https://zsrobinson.com)).

The code for this portfolio is licensed under the MIT license (see [`LICENSE.txt`](https://github.com/zsrobinson/portfolio/blob/main/LICENSE.txt)), with attribution being appreciated.
