/** Pôles : estimateurs de prix (applications, caméras, solaire, diagnostic). */
// Point d'entrée : un fichier par pôle (./estimators-*.ts)
export { solutionsEstimator } from "./estimators-solutions";
export { cameraEstimator, solarEstimator } from "./estimators-infrastructures";
export { diagnosticEstimator } from "./estimators-conseil";
