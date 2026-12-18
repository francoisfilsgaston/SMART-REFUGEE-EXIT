import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import User from "../models/User.js";
import { connectDB } from "../config/database.js";

// Créer un CAMP_ADMIN pour les tests
const createTestCampAdmin = async () => {
    try {
        await connectDB();

        const email = "campadmin.test@smartrefugee.com";

        // Vérifier si le compte existe déjà
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            console.log("Le compte CAMP_ADMIN existe déjà.");
            process.exit(0);
        }

        // Vérifier l'identifiant du camp
        const campId = "6b018c3c7c80d13be2e47707";

        if (!mongoose.Types.ObjectId.isValid(campId)) {
            throw new Error("Identifiant du camp invalide.");
        }

        // Chiffrer le mot de passe
        const hashedPassword = await bcrypt.hash("CampAdmin123!", 12);

        // Créer le compte
        const admin = await User.create({
            fullName: "Administrateur de camp de Nyankanda pour teste",
            email,
            password: hashedPassword,
            role: "CAMP_ADMIN",
            assignedCamps: [campId]
        });

        console.log("CAMP_ADMIN créé avec succès !");
        console.log(admin.email);
        console.log(admin.role);
        console.log(admin.assignedCamps);

        process.exit(0);

    } catch (error) {
        console.error("Erreur :", error);
        process.exit(1);
    }
};

createTestCampAdmin();