import { DurableObject } from "cloudflare:workers";
import { QUOTES_LIST, type QuoteType } from "./quotes-list";

export class QuoteStore extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, quote TEXT NOT NULL,
      approved INTEGER NOT NULL DEFAULT 0,
      UNIQUE(name, quote)
    )`);
    const columns = ctx.storage.sql.exec("PRAGMA table_info(submissions)").toArray();
    if (!columns.some(column => column.name === "affiliation")) {
      ctx.storage.sql.exec("ALTER TABLE submissions ADD COLUMN affiliation TEXT NOT NULL DEFAULT ''");
    }
  }

  submit({ name, quote, affiliation }: QuoteType) {
    return this.ctx.storage.sql.exec(
      "INSERT INTO submissions(name, quote, affiliation) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING id",
      name, quote, affiliation
    ).toArray().length > 0;
  }

  pending() {
    return this.ctx.storage.sql.exec<QuoteType & { id: number }>(
      "SELECT id, name, quote, affiliation FROM submissions WHERE approved = 0 ORDER BY id LIMIT 50"
    ).toArray();
  }

  review(id: number, action: "approve" | "reject") {
    return this.ctx.storage.sql.exec(
      action === "approve"
        ? "UPDATE submissions SET approved = 1 WHERE id = ? AND approved = 0"
        : "DELETE FROM submissions WHERE id = ? AND approved = 0",
      id
    ).rowsWritten > 0;
  }

  approved() {
    return this.ctx.storage.sql.exec<QuoteType>(
      "SELECT name, affiliation, quote FROM submissions WHERE approved = 1 ORDER BY id"
    ).toArray();
  }
}

export const store = (env: Env) => env.QUOTES.getByName("dgsw");

export async function publicQuotes(env: Env) {
  return QUOTES_LIST.concat(await store(env).approved());
}
