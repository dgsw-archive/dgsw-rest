import { OpenAPIRoute, Str } from "chanfana";
import { z } from "zod";
import { type AppContext } from "../types";
import { publicQuotes } from "../data/store";

export class RandomQuote extends OpenAPIRoute {
  schema = {
    tags: ["Quote"],
    summary: "Get DGSW people Quote",
    responses: {
      "200": {
        description: "DGSW 누군가의 명언을 응답합니다.",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              result: z.object({
                name: Str({ example: "홍길동" }),
                affiliation: Str({ example: "9기" }),
                quote: Str({ example: "동에 번쩍 서에 번쩍" }),
              }),
            }),
          },
        },
      },
    },
  };

  async handle(c: AppContext) {
    const quotes = await publicQuotes(c.env);
    const randomIndex = Math.floor(Math.random() * quotes.length);
    const randomComment = quotes[randomIndex];

    return {
      success: true,
      result: randomComment
    };
  }
}
