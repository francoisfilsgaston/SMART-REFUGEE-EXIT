import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { connectDB } from "../config/database.js";

// Créer un agent de contrôle pour les tests
const createTestControlAgent = async () => {
    try {
        await connectDB();

        const email = "control.test@smartrefugee.com";

        // Vérifier si le compte existe déjà
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log("Le compte CONTROL_AGENT existe déjà.");
            process.exit(0);
        }

        // Chiffrer le mot de passe
        const hashedPassword = await bcrypt.hash("Control123!", 12);

        // Créer le compte
        const agent = await User.create({
            fullName: "Agent de contrôle de test",
            email,
            password: hashedPassword,
            role: "CONTROL_AGENT"
        });

        console.log("Agent de contrôle créé avec succès !");
        console.log(agent.email);
        console.log(agent.role);

        process.exit(0);

    } catch (error) {
        console.error("Erreur :", error);
        process.exit(1);
    }
};

createTestControlAgent();