import { createApp } from './app';

const PORT = Number(process.env.PORT) || 4000;
// Bind to loopback only by default: this service writes files and runs build
// commands on the host, so it must not be reachable from other machines.
const HOST = process.env.HOST || '127.0.0.1';

const app = createApp();
app.listen(PORT, HOST, () => {
  // eslint-disable-next-line no-console
  console.log(`ProjectCreator generation service listening on http://${HOST}:${PORT}`);
});
