// Middleware d'autorisation par rôle
export const authorize = (...allowedRoles) => {   //Les trois points ... permettent de recevoir plusieurs rôles.

    return (req, res, next) => {

        // Vérifier que l'utilisateur est authentifié
        if (!req.user) {
            return res.status(401).json({          //401 Unauthorized : l'utilisateur n'est pas authentifié.
                success: false,
                message: "Authentification requise."
            });
        }

        // Vérifier si le rôle de l'utilisateur est autorisé
        if (!allowedRoles.includes(req.user.role)) {  //Vérifie si le rôle de l'utilisateur connecté appartient à la liste des rôles autorisés.
            return res.status(403).json({            //403 Forbidden : l'utilisateur est authentifié, mais il ne possède pas les permissions nécessaires.
                success: false,
                message: "Accès refusé. Vous n'avez pas les permissions nécessaires."
            });
        }

        // Autoriser la poursuite de la requête
        next();
    };
};