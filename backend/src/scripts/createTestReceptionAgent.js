import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { connectDB } from "../config/database.js";

const createTestReceptionAgent = async () => {
    try {
        // 1. Connexion à MongoDB
        await connectDB();

        // 2. Vérifier si l'utilisateur existe déjà
        const existingUser = await User.findOne({
            email: "reception.test@smartrefugee.com"
        });

        if (existingUser) {
            console.log("Cet agent existe déjà.");
            process.exit(0);
        }

        // 3. Hacher le mot de passe
        const hashedPassword = await bcrypt.hash("Reception123!", 12);

        // 4. Préparer les informations de l'utilisateur
        const userData = {
            fullName: "Agent de réception de test",
            email: "reception.test@smartrefugee.com",
            password: hashedPassword,
            role: "RECEPTION_AGENT"
        };

        // 5. Créer l'utilisateur dans MongoDB
        const newUser = await User.create(userData);

        console.log("Agent créé avec succès !");
        console.log("Identifiant :", newUser._id);
        console.log("Nom :", newUser.fullName);
        console.log("Rôle :", newUser.role);

        process.exit(0);

    } catch (error) {
        console.error("Erreur :", error.message);
        process.exit(1);
    }
};

createTestReceptionAgent();