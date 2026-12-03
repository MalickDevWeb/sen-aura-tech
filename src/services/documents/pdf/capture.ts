/** Capture d'un élément de la page en PNG ou en PDF (cartes, badges, certificats). */
// Point d'entrée : PNG et PDF rangés dans ./capture/
export { getElementAsPngFile, downloadElementAsPNG } from "./capture/png";
export { downloadElementAsPDF } from "./capture/pdf";
