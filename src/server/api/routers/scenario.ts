import { createTRPCRouter, protectedProcedure, publicProcedure } from "@/server/api/trpc";
import { z } from "zod";

export const scenarioRouter = createTRPCRouter({
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const scenario = await ctx.db.scenario.findUnique({
        where: { id: input.id },
      });

      if (!scenario) {
        throw new Error("Scenario not found");
      }

      return scenario;
    }),

  list: protectedProcedure.query(({ ctx }) => {
    return ctx.db.scenario.findMany({
      where: { userId: ctx.session.user.id },
      orderBy: { updatedAt: "desc" },
    });
  }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.scenario.delete({
        where: { id: input.id, userId: ctx.session.user.id },
      });
    }),

  duplicate: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const source = await ctx.db.scenario.findUnique({
        where: { id: input.id, userId: ctx.session.user.id },
      });
      if (!source) throw new Error("Scenario not found");
      return ctx.db.scenario.create({
        data: {
          name: `${source.name} (copy)`,
          description: source.description,
          data: source.data ?? {},
          startTime: source.startTime,
          timeZone: source.timeZone,
          userId: ctx.session.user.id,
        },
      });
    }),

  save: protectedProcedure
    .input(z.object({
      id: z.string().optional(),
      name: z.string(),
      description: z.string().optional(),
      data: z.any(), // The full scenario object
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, name, description, data } = input;

      if (id) {
        return ctx.db.scenario.update({
          where: { id, userId: ctx.session.user.id },
          data: {
            name,
            description,
            data,
            startTime: data.startTime ? BigInt(data.startTime) : null,
            timeZone: data.timeZone || "UTC",
          },
        });
      }

      return ctx.db.scenario.create({
        data: {
          name,
          description,
          data,
          startTime: data.startTime ? BigInt(data.startTime) : null,
          timeZone: data.timeZone || "UTC",
          userId: ctx.session.user.id,
        },
      });
    }),
});
