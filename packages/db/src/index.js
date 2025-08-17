// packages/db/src/index.js
import { PrismaClient } from "../generated/prisma/index.js";

export const prismaClient = new PrismaClient();
export { PrismaClient };