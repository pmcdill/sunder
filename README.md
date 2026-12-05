# Sunder Construction website

Static site for Sunder Construction LLC: About, Projects and Contact.

## Preview locally

```sh
npx serve .
```

Then open the address it prints. Pages use clean URLs (`/projects`), which `serve` and Vercel both handle.

## Deploy

The site is set up for Vercel, with clean URLs and caching in `vercel.json`. There's no build step: import the repo, choose framework preset "Other", and leave the build command and output directory empty. Every push to `main` deploys to production, and branches get preview links.

## Before launch

- Fill in the bracketed placeholders: contact details, license number, Ky's quote, project copy and the testimonial.
- Add project photos and Ky's portrait (see `CLAUDE.md`).
- Send a test request through the contact form and confirm it lands in JobTread.
- Self-host the licensed BD Plakatbau and Stymie fonts.
- Connect the domain in Vercel, then add canonical URLs and a sitemap.

See `CLAUDE.md` for structure, brand rules and design details.
