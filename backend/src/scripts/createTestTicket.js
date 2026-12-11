import { randomBytes, createHash } from "node:crypto";

import { connectDB } from "../config/database.js";
import Refugee from "../models/Refugee.js";
import ExitRequest from "../models/ExitRequest.js";
import User from "../models/User.js";
import Ticket from "../models/Ticket.js";

const createTestTicket = async () => {
    try {
        // 1. Connexion à MongoDB
        await connectDB();

        // 2. Rechercher le réfugié
        const refugee = await Refugee.findOne({
            officialId: "REF-TEST-002"
        });

        if (!refugee) {
            throw new Error("Réfugié introuvable.");
        }

        // 3. Rechercher sa demande approuvée
        const exitRequest = await ExitRequest.findOne({
            refugee: refugee._id,
            status: "APPROVED"
        }).sort({ createdAt: -1 });

        if (!exitRequest) {
            throw new Error("Aucune demande approuvée trouvée.");
        }

        // 4. Vérifier si un billet existe déjà
        const existingTicket = await Ticket.findOne({
            exitRequest: exitRequest._id
        });

        if (existingTicket) {
            throw new Error("Un billet existe déjà pour cette demande.");
        }

        // 5. Rechercher l'administrateur de test
        const admin = await User.findOne({
            email: "admin.test@smartrefugee.com"
        });

        if (!admin) {
            throw new Error("Administrateur de test introuvable.");
        }

        // 6. Générer un token aléatoire et son hash
        const token = randomBytes(32).toString("hex");

        const qrTokenHash = createHash("sha256")
            .update(token)
            .digest("hex");

        // 7. Créer le billet
        const newTicket = await Ticket.create({
            exitRequest: exitRequest._id,
            ticketNumber: `TEST-${Date.now()}`,
            qrTokenHash,
            issuedBy: admin._id,
            validFrom: exitRequest.departureDate,
            expiresAt: exitRequest.returnDate,
            status: "ACTIVE"
        });

        console.log("Billet de test créé avec succès !");
        console.log("Numéro :", newTicket.ticketNumber);
        console.log("Identifiant :", newTicket._id);
        console.log("Statut :", newTicket.status);

        process.exit(0);

    } catch (error) {
        console.error("Erreur :", error.message);
        process.exit(1);
    }
};

createTestTicket();