/** Word the person types to confirm; kadesh-back validates the same one (`DELETE_ACCOUNT_CONFIRMATION`). */
export const DELETE_ACCOUNT_CONFIRMATION = "ELIMINAR";

/** What deleting the account removes or keeps (same list as the mobile app). */
export const DELETED_DATA = [
  "Tu nombre, correo, teléfono, foto y contraseña.",
  "Tu zona de alertas y tus notificaciones.",
] as const;

export const KEPT_DATA = [
  "Los reportes y comentarios que publicaste se quedan, pero aparecen como «Usuario eliminado», para no perder pistas de mascotas perdidas.",
] as const;
