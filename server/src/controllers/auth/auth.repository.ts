import prisma from "../../utils/prismaInstance";

export const updateAccount = async (
  userId: string,
  data: {
    name?: string;
    email?: string;
    city?: string | null;
    state?: string | null;
    country?: string | null;
  }
) => {
  return prisma.user.update({
    where: {
      id: userId,
    },
    data,
    select: {
      id: true,
      name: true,
      email: true,
      city: true,
      state: true,
      country: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};
