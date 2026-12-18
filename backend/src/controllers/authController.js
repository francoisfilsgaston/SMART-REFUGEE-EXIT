import { loginService } from "../services/authService.js";

// Contrôleur de connexion
export const login = async (req, res) => {
    try {
        // Récupérer les identifiants envoyés par le client
        const { email, password } = req.body;

        // Vérifier les données obligatoires
        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Veuillez fournir un email et un mot de passe."
            });
        }

        // Appeler le service de connexion
        const result = await loginService(email, password);

        // Retourner le token et les informations de l'utilisateur
        return res.status(200).json({
            success: true,
            message: "Connexion réussie.",
            data: result
        });

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: error.message
        });
    }
};