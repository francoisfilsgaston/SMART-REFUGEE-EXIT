import jwt from "jsonwebtoken";

import User from "../models/User.js";
import { ENV } from "../config/env.js";

// Middleware d'authentification
export const authenticate = async (req, res, next) => {
    try {
        // 1. Récupérer le token dans les en-têtes HTTP
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentification requise. Veuillez vous connecter."
            });
        }

        // 2. Extraire le token
        const token = authHeader.split(" ")[1];

        // 3. Vérifier la signature et la validité du token
        const decoded = jwt.verify(token, ENV.JWT_SECRET);     //Cette instruction vérifie que le token a été signé avec notre clé secrète et qu'il n'est pas expiré.

        // 4. Vérifier que le token contient un identifiant utilisateur
        if (!decoded.sub) {
            return res.status(401).json({
                success: false,
                message: "Token invalide."
            });
        }

        // 5. Retrouver l'utilisateur dans MongoDB
        const user = await User.findById(decoded.sub);          //Nous retrouvons l'utilisateur dans MongoDB à partir de son identifiant.

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Compte introuvable ou désactivé."
            });
        }

        // 6. Mettre l'utilisateur à disposition des contrôleurs
        req.user = user;    //Elle permet aux prochains éléments de la requête (autres middlewares et contrôleurs) d'accéder directement à l'utilisateur authentifié.

        // 7. Autoriser la poursuite de la requête
        next();    //Cette instruction autorise Express à continuer vers le prochain middleware ou contrôleur.

    } catch (error) {
        // Token expiré ou invalide
        if (
            error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Token invalide ou expiré. Veuillez vous reconnecter."
            });
        }

        // Autres erreurs (par exemple, erreur MongoDB)
        return res.status(500).json({
            success: false,
            message: "Erreur lors de la vérification de l'authentification."
        });
    }
};