import express from "express";
import { approveExitRequest, createExitRequest, rejectExitRequest } from "../controllers/exitRequestController.js";

const router = express.Router();

//POST: Créer une demande de sortie
router.post("/", createExitRequest);

// PATCH : Approuver une demande de sortie
router.patch("/:id/approve", approveExitRequest);

// PATCH : Rejeter une demande de sortie
router.patch("/:id/reject", rejectExitRequest);


export default router;