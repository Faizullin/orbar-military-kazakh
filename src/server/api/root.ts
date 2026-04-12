import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { topographicSymbolRouter } from "@/server/api/routers/topographic-symbol";
import { userRouter } from "@/server/api/routers/user";
import { scenarioRouter } from "@/server/api/routers/scenario";

export const appRouter = createTRPCRouter({
    topographicSymbol: topographicSymbolRouter,
    user: userRouter,
    scenario: scenarioRouter,
});

export type AppRouter = typeof appRouter;

export const createCaller = createCallerFactory(appRouter);
