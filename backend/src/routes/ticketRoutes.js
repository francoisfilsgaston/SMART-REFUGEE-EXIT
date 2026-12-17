import express from "express";

import { createTicket, verifyTicket } from "../controllers/ticketController.js";

const router = express.Router();

// Créer un billet pour une demande approuvée
router.post("/requests/:requestId", createTicket);
// Vérifier un billet avec son QR code
router.post("/verify", verifyTicket);

export default router;