import { z } from "zod";
import { objectIdSchema } from "./common";

export const reviewSubmitSchema = z.object({
  vocabularyWordId: objectIdSchema,
  rating: z.enum(["again", "hard", "good", "easy"]),
});
