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

// Service pour enregistrer la révocation d'un billet
export const createTicketRevocationLogService = async (ticketId, adminId, revocationReason, ipAddress) => {

    const auditLog = await AuditLog.create({

        // Administrateur ayant révoqué le billet
        performedBy: adminId,

        // Action effectuée
        action: AUDIT_ACTIONS.TICKET_REVOKED,

        // Type de ressource
        resourceType: "Ticket",

        // Identifiant du billet
        resourceId: ticketId,

        // Motif de révocation
        description: `Révocation du billet : ${revocationReason}`,

        // Adresse IP de l'administrateur
        ipAddress: ipAddress || null

    });

    return auditLog;
};