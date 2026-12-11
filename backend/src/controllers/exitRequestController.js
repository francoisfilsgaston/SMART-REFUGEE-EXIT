import { approveExitRequestService, createExitRequestService, rejectExitRequestService } from "../services/exitRequestService.js";

//Controller pour Créer une demande de sortie
export const createExitRequest = async (req, res) => {
    try {

        // Appeler le Service
        const exitRequest = await createExitRequestService(req.body);

        // Retourner la réponse
        res.status(201).json({
            success: true,
            message: "Demande de sortie créée avec succès.",
            data: exitRequest
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};

// Controller pour approuver une demande de sortie
export const approveExitRequest = async (req, res) => {
    try {

        // Récupérer l'identifiant de la demande
        const { id } = req.params;

        // Récupérer l'identifiant de l'administrateur
        const { adminId } = req.body;

        // Appeler le service
        const approvedRequest = await approveExitRequestService(
            id,
            adminId
        );

        // Retourner la réponse
        res.status(200).json({
            success: true,
            message: "Demande de sortie approuvée avec succès.",
            data: approvedRequest
        });

    } catch (error) {

        res.status(400).json({
            success: false,
            message: error.message
        });

    }
};

// Controller pour rejeter une demande de sortie
export const rejectExitRequest = async (req, res) => {
    try {
        const { id } = req.params;
        const { adminId, rejectionReason } = req.body;

        const rejectedRequest = await rejectExitRequestService(
            id,
            adminId,
            rejectionReason
        );

        res.status(200).json({
            success: true,
            message: "Demande de sortie rejetée avec succès.",
            data: rejectedRequest
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};