import express from "express";

import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";

import { createTicket, verifyTicket } from "../controllers/ticketController.js";

const router = express.Router();

const adminAccess = [
    authenticate,                           //vérifie que l'utilisateur est connecté et que son compte est actif.
    authorize("SUPER_ADMIN", "CAMP_ADMIN")  //vérifie qu'il possède le rôle SUPER_ADMIN ou CAMP_ADMIN
];
const ticketAccess = [
    authenticate,
    authorize("CONTROL_AGENT", "SUPER_ADMIN", "CAMP_ADMIN"),
];



// Vérifier un billet avec son QR code
router.post("/verify", ticketAccess, verifyTicket);

// Créer un billet pour une demande approuvée
router.post("/:requestId", adminAccess, createTicket);

export default router;