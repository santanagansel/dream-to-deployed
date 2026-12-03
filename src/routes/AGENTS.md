# Public entry and authentication
- `/` is the public product presentation; `/login` is authentication and the PWA launch target. Why: visitors can learn about the product while installed-app users retain direct session access.
- Keep unauthenticated operational redirects pointed at `/login`; the public page stays available to signed-in users and links to their panel. Why: marketing and operational navigation must remain separate.
