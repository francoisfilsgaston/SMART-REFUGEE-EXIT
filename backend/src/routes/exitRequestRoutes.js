import express from "express";
import { approveExitRequest, createExitRequest, getAllExitRequests, getExitRequestById, getExitRequestsByCamp, getExitRequestsByStatus, rejectExitRequest } from "../controllers/exitRequestController.js";

const router = express.Router();

//POST: Créer une demande de sortie
router.post("/", createExitRequest);

// PATCH : Approuver une demande de sortie
router.patch("/:id/approve", approveExitRequest);

// PATCH : Rejeter une demande de sortie
router.patch("/:id/reject", rejectExitRequest);

// GET : Récupérer toutes les demandes de sortie
router.get("/admin/:adminId", getAllExitRequests);

// GET : Récupérer une demande précise
router.get("/admin/:adminId/:id", getExitRequestById);

// GET : Récupérer les demandes selon leur statut
router.get("/admin/:adminId/status/:status", getExitRequestsByStatus);

// GET : Récupérer les demandes d'un camp précis
router.get("/admin/:adminId/camp/:campId", getExitRequestsByCamp);


export default router;