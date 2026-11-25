import type { Access, FieldAccess } from "payload";

/* Права доступа для коллекций Payload. Роли: admin — разработчик, artist — художник */

export const isLoggedIn: Access = ({ req }) => Boolean(req.user);

export const isAdmin: Access = ({ req }) => req.user?.role === "admin";

export const isAdminField: FieldAccess = ({ req }) => req.user?.role === "admin";

/** Админ видит всех, остальные — только себя */
export const isAdminOrSelf: Access = ({ req }) => {
  if (!req.user) return false;
  if (req.user.role === "admin") return true;
  return { id: { equals: req.user.id } };
};
