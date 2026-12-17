import AuditLog, { AUDIT_ACTIONS } from "../models/AuditLog.js";

// Service pour enregistrer une vérification de billet
export const createTicketVerificationLogService = async (ticketId, agentId, ipAddress, verificationStatus) => {

    // Créer l'enregistrement dans MongoDB
    const auditLog = await AuditLog.create({

        // Agent ayant effectué le contrôle
        performedBy: agentId || null,

        // Action effectuée
        action: AUDIT_ACTIONS.TICKET_VERIFIED,

        // Type de ressource
        resourceType: "Ticket",

        // Identifiant du billet, ou null si inconnu
        resourceId: ticketId || null,

        // Description du résultat du contrôle
        description: `Vérification du billet : ${verificationStatus}`,

        // Adresse IP de l'agent
        ipAddress: ipAddress || null

    });

    return auditLog;
};