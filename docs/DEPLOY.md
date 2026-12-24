# Putting the public demo online

The demo runs in a container on the homelab, and a Cloudflare tunnel publishes it at
<https://samepage.franciscodlx.dev>. It has no secrets and only fictional teams ([ADR 0010](adr/0010-a-public-demo.md)).

1. **Deploy.** With Tailscale on:

   ```bash
   pnpm container:smoke    # optional: tests the image on this computer
   pnpm deploy:homelab     # copies the sources, builds there, restarts, and plays a session through the public address
   ```

2. **The address, only once.** In the Cloudflare dashboard: Zero Trust, Networks, Tunnels, the tunnel of the homelab,
   Public Hostname, Add. Subdomain `samepage`, domain `franciscodlx.dev`, type `HTTP`, URL `localhost:7360`.

3. **Check it from outside** at any time. It plays a whole session with six people and deletes it:

   ```bash
   pnpm play https://samepage.franciscodlx.dev
   ```

Logs: `ssh franciscodlx@nitro-lab docker logs --tail 50 same-page-app-1`. Sessions are in the `same-page_data` volume and survive a
deployment.

**During judging (January 27 to February 3, 2027)** the computer and the tunnel have to stay on.
