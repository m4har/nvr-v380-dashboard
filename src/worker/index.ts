import { startJanitor } from "../lib/janitor-loop";

async function main() {
  await startJanitor();
}

main();
