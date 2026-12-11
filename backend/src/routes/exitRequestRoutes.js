import express from "express";
import { approveExitRequest, createExitRequest } from "../controllers/exitRequestController.js";

const router = express.Router();

//POST: Créer une demande de sortie
router.post("/", createExitRequest);

// PATCH : Approuver une demande de sortie
router.patch("/:id/approve", approveExitRequest);


export default router;