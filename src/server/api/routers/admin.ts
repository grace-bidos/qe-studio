import { z } from "zod";
import { TRPCError } from "@trpc/server";

import {
  createTRPCRouter,
  adminProcedure,
} from "~/server/api/trpc";

export const adminRouter = createTRPCRouter({
  // Get all pending users (not approved)
  getPendingUsers: adminProcedure.query(async ({ ctx }) => {
    const users = await ctx.db.user.findMany({
      where: { isApproved: false },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return users;
  }),

  // Get all approved users
  getApprovedUsers: adminProcedure.query(async ({ ctx }) => {
    const users = await ctx.db.user.findMany({
      where: { isApproved: true },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        approvedAt: true,
        approvedBy: true,
      },
      orderBy: { approvedAt: "desc" },
    });
    return users;
  }),

  // Approve a user
  approveUser: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: {
          isApproved: true,
          approvedAt: new Date(),
          approvedBy: "admin", // TODO: Get actual admin user ID
        },
      });
      return user;
    }),

  // Revoke approval from a user
  revokeApproval: adminProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: {
          isApproved: false,
          approvedAt: null,
          approvedBy: null,
        },
      });
      return user;
    }),
});