# invoice-hub

<div align="center" style="margin: 30px;">
    <a href="https://refine.dev">
    <img alt="refine logo" src="https://refine.ams3.cdn.digitaloceanspaces.com/readme/refine-readme-banner.png">
    </a>
</div>
<br/>

This [Refine](https://github.com/refinedev/refine) project was generated with [create refine-app](https://github.com/refinedev/refine/tree/master/packages/create-refine-app).

## Getting Started

[Demo site](https://refine-invoice-orcin.vercel.app/invoices/list)

This project is a demonstration of a refined application with the following tech stack:

- Next.js as the React framework :white_check_mark:
- Typescript for static type checking :white_check_mark:
- Refine for building internal tools, admin panels, dashboards & B2B apps :white_check_mark:
- AdonisJS as the backend framework :arrow_forward:
- PostgreSQL as the database :arrow_forward:

A React Framework for building internal tools, admin panels, dashboards & B2B apps with unmatched flexibility ✨

Refine's hooks and components simplifies the development process and eliminates the repetitive tasks by providing industry-standard solutions for crucial aspects of a project, including authentication, access control, routing, networking, state management, and i18n.

## Signing in

The app has one owner and no accounts. Without a session nobody can open the invoice pages or use the API.

1. Run `npm run hash-password` and type a new password (at least 14 characters). It prints two settings, `OWNER_PASSWORD_HASH` and `SESSION_SECRET`.
2. Add both where the app runs: on Vercel under Settings > Environment Variables, on your own computer in `.env.local`. Keep the password itself in a password manager, and none of the three in the repository.
3. Deploy again (or restart), then sign in at `/sign-in`.

If a setting is missing or damaged, the app stays closed. A session ends after 12 hours. Changing either setting signs everyone out at once.

**How strong is it?** After five wrong passwords an address has to wait 15 minutes. That count is kept in the server's memory, so that signing in works without a database. It starts again when the server restarts, and every copy of the app that the host runs counts for itself. It stops quick guessing, not someone who uses many addresses. The long password is the real protection, so use a random one. A rate limit rule for `/api/auth/sign-in` in the Vercel Firewall adds a limit that all copies share. Signing out removes the session from the browser, but a copied session would work until its 12 hours are over, unless you change `SESSION_SECRET`.

## Available Scripts

### Running the development server.

```bash
    npm run dev
```

### Building for production.

```bash
    npm run build
```

### Running the production server.

```bash
    npm run start
```

### Running the tests.

```bash
    npm test
```

## Learn More

To learn more about **Refine**, please check out the [Documentation](https://refine.dev/docs)

- **REST Data Provider** [Docs](https://refine.dev/docs/core/providers/data-provider/#overview)
- **Material UI** [Docs](https://refine.dev/docs/ui-frameworks/mui/tutorial/)

## License

MIT
