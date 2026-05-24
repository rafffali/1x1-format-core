import { writeFileSync } from "fs";
import { zodToJsonSchema } from "zod-to-json-schema";
import { JournalDeCoupleSchema } from "../dist/schema.js";

const jsonSchema = zodToJsonSchema(JournalDeCoupleSchema, {
  name: "JournalDeCouple",
  $refStrategy: "none",
});

writeFileSync(
  new URL("../schema.json", import.meta.url),
  JSON.stringify(jsonSchema, null, 2),
  "utf-8"
);

console.log("schema.json generated successfully.");
