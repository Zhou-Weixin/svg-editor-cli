import { assemble } from "./host/assemble";

void assemble(process.argv.slice(2)).run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error("error: " + message.replace(/[\r\n]+/g, " "));
  process.exitCode = 1;
});
