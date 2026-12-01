// Thème saisonnier : actif automatiquement pendant les fêtes de fin d'année,
// sans nouvelle version à publier pour l'activer ou le retirer.

/** Du 1er décembre au 6 janvier inclus (heure locale). */
export function isHolidaySeason(date: Date): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return month === 11 || (month === 0 && day <= 6);
}
