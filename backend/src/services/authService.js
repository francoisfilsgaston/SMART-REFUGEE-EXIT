import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import { ENV } from "../config/env.js";

// Service de connexion
export const loginService = async (email, password) => {

    // 1. Rechercher l'utilisateur dans MongoDB
    const user = await User.findOne({
        email: email.trim().toLowerCase()
    }).select("+password");               //Récupère le mot de passe qui est normalement masqué dans ton modèle.

    // 2. Vérifier si l'utilisateur existe
    if (!user) {
        throw new Error("Identifiants invalides ou compte désactivé.");
    }

    // 3. Vérifier le mot de passe
    const passwordIsValid = await bcrypt.compare(      //Compare le mot de passe saisi avec le mot de passe crypté enregistré
        password,
        user.password
    );

    if (!passwordIsValid || !user.isActive) {
        throw new Error("Identifiants invalides ou compte désactivé.");
    }

    // 4. Générer le token JWT
    const token = jwt.sign(      //jwt.sign(): 	Génère un token JWT
        {
            sub: user._id.toString(),    //sub: Contient l'identifiant MongoDB de l'utilisateur.
            role: user.role
        },
        ENV.JWT_SECRET,
        {
            expiresIn: "8h"     //Le token expire après 8 heures
        }
    );

    // 5. Préparer les informations publiques de l'utilisateur
    return {
        token,
        user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role
        }
    };
};