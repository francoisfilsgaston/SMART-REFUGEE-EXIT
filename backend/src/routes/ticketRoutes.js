import express from "express";

import { createTicket } from "../controllers/ticketController.js";

const router = express.Router();

// Créer un billet pour une demande approuvée
router.post("/requests/:requestId", createTicket);

export default router;