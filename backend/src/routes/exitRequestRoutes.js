import express from "express";
import { authenticate } from "../middlewares/authMiddleware.js";
import { authorize } from "../middlewares/authorize.js";
import { approveExitRequest, createExitRequest, getAllExitRequests, getExitRequestById, getExitRequestsByCamp, getExitRequestsByStatus, rejectExitRequest } from "../controllers/exitRequestController.js";

const router = express.Router();

const adminAccess = [
    authenticate,                           //vérifie que l'utilisateur est connecté et que son compte est actif.
    authorize("SUPER_ADMIN", "CAMP_ADMIN")  //vérifie qu'il possède le rôle SUPER_ADMIN ou CAMP_ADMIN
];

//POST: Créer une demande de sortie
router.post("/", createExitRequest);

// Approuver une demande (SUPER_ADMIN et CAMP_ADMIN)
router.patch("/:id/approve", adminAccess, approveExitRequest);

// Rejeter une demande (SUPER_ADMIN et CAMP_ADMIN)
router.patch("/:id/reject", adminAccess, rejectExitRequest);

// Récupérer toutes les demandes
router.get("/", adminAccess, getAllExitRequests);

// Récupérer les demandes par statut
router.get("/status/:status", adminAccess, getExitRequestsByStatus);

// Récupérer les demandes par camp
router.get("/camp/:campId", adminAccess, getExitRequestsByCamp);

// Récupérer une demande par son ID
router.get("/:id", adminAccess, getExitRequestById);


export default router;