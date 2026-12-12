import { approveExitRequestService, createExitRequestService, getAllExitRequestsService, getExitRequestByIdService, getExitRequestsByCampService, getExitRequestsByStatusService, rejectExitRequestService } from "../services/exitRequestService.js";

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

// Controller pour récupérer toutes les demandes de sortie
export const getAllExitRequests = async (req, res) => {
    try {
        const { adminId } = req.params;

        const requests = await getAllExitRequestsService(adminId);

        res.status(200).json({
            success: true,
            message: "Demandes de sortie récupérées avec succès.",
            total: requests.length,
            data: requests
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Controller pour récupérer une demande précise
export const getExitRequestById = async (req, res) => {
    try {
        const { id, adminId } = req.params;

        const request = await getExitRequestByIdService(
            id,
            adminId
        );

        res.status(200).json({
            success: true,
            message: "Demande de sortie récupérée avec succès.",
            data: request
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Controller pour récupérer les demandes selon leur statut
export const getExitRequestsByStatus = async (req, res) => {
    try {
        const { adminId, status } = req.params;

        const requests = await getExitRequestsByStatusService(status, adminId);

        res.status(200).json({
            success: true,
            message: "Demandes récupérées avec succès.",
            status: status,
            total: requests.length,
            data: requests
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Controller pour récupérer les demandes d'un camp précis
export const getExitRequestsByCamp = async (req, res) => {
    try {
        const { adminId, campId } = req.params;

        const requests = await getExitRequestsByCampService(
            campId,
            adminId
        );

        res.status(200).json({
            success: true,
            message: "Demandes du camp récupérées avec succès.",
            campId: campId,
            total: requests.length,
            data: requests
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};